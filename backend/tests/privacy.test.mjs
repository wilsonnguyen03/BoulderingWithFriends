import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, afterEach, before, beforeEach, describe, test } from 'node:test';

import { startDatabase } from './database.mjs';

const TABLES = ['profiles', 'places', 'climbs', 'follows', 'cheers', 'blocks', 'reports'];
const denied = /permission denied/;
const brokeRule = /row-level security/;
const badValue = /violates check constraint/;
const steps = JSON.stringify([{ id: 'a', label: 'Blue', colorId: 'blue' }, { id: 'b', label: 'V5' }]);

// Every test runs on both kinds of project: old ones that open new tables to everyone, and
// new ones that open nothing.
for (const open of [true, false]) {
  describe(open ? 'project with open defaults' : 'project with closed defaults', () => {
    let db;
    // Mika has a shared and a private climb. Jun follows Mika. Tess follows nobody.
    let mika, jun, tess, asMika, asJun, asTess, gym, garage, shared, secret;

    const addPerson = async (handle) => {
      const id = randomUUID();
      await db.owner('insert into auth.users (id) values ($1)', [id]);
      await db.server('insert into profiles (id, name, handle) values ($1, $2, $3)', [id, handle, handle]);
      return id;
    };
    const addPlace = async (as, name) => {
      const id = randomUUID();
      await as('insert into places (id, name, steps) values ($1, $2, $3)', [id, name, steps]);
      return id;
    };
    const addClimb = async (as, placeId, change = {}) => {
      const climb = {
        id: randomUUID(),
        place_id: placeId,
        climbed_at: '2026-12-20T08:00:00Z',
        grade_step_id: 'a',
        grade_label: 'Blue',
        grade_color: 'blue',
        difficulty: 0.5,
        hold_color: 'blue',
        shape_family: 'jug',
        shape_seed: 12,
        result: 'sent',
        attempts: 3,
        ...change,
      };
      const keys = Object.keys(climb);
      await as(
        `insert into climbs (${keys}) values (${keys.map((_, i) => `$${i + 1}`)})`,
        Object.values(climb),
      );
      return climb.id;
    };
    const ids = async (as, table, column = 'id') =>
      (await as(`select ${column} as id from ${table}`)).rows.map((row) => row.id).sort();
    const follow = (as, id) => as('insert into follows (followee_id) values ($1)', [id]);
    const block = (as, id) => as('insert into blocks (blocked_id) values ($1)', [id]);

    before(async () => (db = await startDatabase({ open })));
    after(() => db.close());
    beforeEach(async () => {
      await db.begin();
      [mika, jun, tess] = [await addPerson('mika'), await addPerson('jun'), await addPerson('tess')];
      [asMika, asJun, asTess] = [db.as(mika), db.as(jun), db.as(tess)];
      gym = await addPlace(asMika, 'Banana Slab');
      garage = await addPlace(asMika, 'Mika’s garage');
      shared = await addClimb(asMika, gym, { shared: true, caption: 'Calves are soup.' });
      secret = await addClimb(asMika, garage);
      await follow(asJun, mika);
    });
    afterEach(() => db.rollback());

    test('every table has row level security on', async () => {
      const { rows } = await db.owner(
        `select relname, relrowsecurity from pg_class
         where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1`,
      );
      assert.deepEqual(rows.map((row) => row.relname), [...TABLES].sort());
      assert.ok(rows.every((row) => row.relrowsecurity));
    });

    test('signed out, nothing can be read or written', async () => {
      for (const table of TABLES) {
        await assert.rejects(db.signedOut(`select * from ${table}`), denied, table);
        await assert.rejects(db.signedOut(`delete from ${table}`), denied, table);
      }
      await assert.rejects(db.signedOut('select * from blocked_people()'), denied);
      await assert.rejects(db.signedOut('select private.hidden_people()'), denied);
    });

    test('nobody can empty a table, which would skip the row rules', async () => {
      for (const table of TABLES) {
        await assert.rejects(asMika(`truncate ${table} cascade`), denied, table);
      }
    });

    test('a table added later starts closed', async () => {
      await db.owner('create table public.later (id int)');
      await assert.rejects(asMika('select * from later'), denied);
    });

    test('private climbs are seen only by their owner', async () => {
      assert.deepEqual(await ids(asMika, 'climbs'), [shared, secret].sort());
      assert.deepEqual(await ids(asJun, 'climbs'), [shared]);
      assert.deepEqual(await ids(asTess, 'climbs'), []);
      await follow(asTess, mika);
      assert.deepEqual(await ids(asTess, 'climbs'), [shared]);
    });

    test('being followed does not let you see your follower’s climbs', async () => {
      const place = await addPlace(asJun, 'Jun’s gym');
      await addClimb(asJun, place, { shared: true });
      assert.deepEqual(await ids(asMika, 'climbs'), [shared, secret].sort());
    });

    test('making a climb private again, or unfollowing, hides it at once', async () => {
      await asMika('update climbs set shared = false where id = $1', [shared]);
      assert.deepEqual(await ids(asJun, 'climbs'), []);
      await asMika('update climbs set shared = true where id = $1', [shared]);
      assert.deepEqual(await ids(asJun, 'climbs'), [shared]);
      await asJun('delete from follows where followee_id = $1', [mika]);
      assert.deepEqual(await ids(asJun, 'climbs'), []);
    });

    test('a place shows only where you can see a climb', async () => {
      assert.deepEqual(await ids(asMika, 'places'), [gym, garage].sort());
      assert.deepEqual(await ids(asJun, 'places'), [gym]);
      assert.deepEqual(await ids(asTess, 'places'), []);
    });

    test('nobody can change or delete someone else’s things', async () => {
      const attempts = [
        ['update climbs set caption = $2 where id = $1', [shared, 'hacked']],
        ['update places set name = $2 where id = $1', [gym, 'hacked']],
        ['update profiles set color = $2 where id = $1', [mika, 'pink']],
        ['delete from climbs where id = $1', [shared]],
        ['delete from places where id = $1', [gym]],
      ];
      for (const [sql, values] of attempts) {
        assert.equal((await asJun(sql, values)).count, 0, sql);
      }
      await assert.rejects(asJun('delete from profiles where id = $1', [mika]), denied);
    });

    test('nobody can write as someone else', async () => {
      const place = await addPlace(asJun, 'Jun’s gym');
      const climb = await addClimb(asJun, place);
      await assert.rejects(addClimb(asJun, gym, { person_id: mika }), brokeRule);
      await assert.rejects(asJun('update climbs set person_id = $1 where id = $2', [mika, climb]), brokeRule);
      await assert.rejects(asJun('update places set owner_id = $1 where id = $2', [mika, place]), brokeRule);
      await assert.rejects(
        asJun('insert into places (id, owner_id, name, steps) values ($1, $2, $3, $4)', [randomUUID(), mika, 'x', steps]),
        brokeRule,
      );
      await assert.rejects(
        asTess('insert into follows (follower_id, followee_id) values ($1, $2)', [jun, tess]),
        brokeRule,
      );
      await assert.rejects(
        asTess('insert into cheers (climb_id, person_id, kind) values ($1, $2, $3)', [shared, jun, 'fist']),
        brokeRule,
      );
      await assert.rejects(
        asTess('insert into blocks (blocker_id, blocked_id) values ($1, $2)', [jun, mika]),
        brokeRule,
      );
      await assert.rejects(
        asTess(`insert into reports (reporter_id, person_id, reason) values ($1, $2, 'spam')`, [jun, mika]),
        brokeRule,
      );
    });

    test('you cannot hand a climb to someone you follow', async () => {
      const place = await addPlace(asJun, 'Jun’s gym');
      const climb = await addClimb(asJun, place, { shared: true });
      await assert.rejects(
        asJun('update climbs set person_id = $1, place_id = $2 where id = $3', [mika, gym, climb]),
        brokeRule,
      );
    });

    test('you cannot log at someone else’s place to make it visible', async () => {
      await assert.rejects(addClimb(asTess, garage), /climbs_own_place/);
    });

    test('names, usernames and bios cannot be changed from the app', async () => {
      for (const column of ['name', 'handle', 'bio', 'id']) {
        await assert.rejects(
          asMika(`update profiles set ${column} = ${column} where id = $1`, [mika]),
          denied,
          column,
        );
      }
      const newcomer = randomUUID();
      await db.owner('insert into auth.users (id) values ($1)', [newcomer]);
      await assert.rejects(
        db.as(newcomer)(`insert into profiles (id, name, handle) values ($1, 'x', 'xyz')`, [newcomer]),
        denied,
      );
      const { count } = await asMika(`update profiles set color = 'pink', family = 'ear' where id = $1`, [mika]);
      assert.equal(count, 1);
      await db.server(`update profiles set name = 'Mika B' where id = $1`, [mika]);
    });

    test('usernames are unique and plain', async () => {
      await assert.rejects(addPerson('mika'), /duplicate key/);
      for (const handle of ['Mika', 'mi', 'mi ka', 'a'.repeat(21), 'mïka']) {
        await assert.rejects(addPerson(handle), badValue, handle);
      }
    });

    test('follows show only to the two people in them', async () => {
      assert.deepEqual(await ids(asMika, 'follows', 'follower_id'), [jun]);
      assert.deepEqual(await ids(asJun, 'follows', 'followee_id'), [mika]);
      assert.deepEqual(await ids(asTess, 'follows', 'follower_id'), []);
      await assert.rejects(follow(asMika, mika), badValue);
      // Tess cannot end it, Mika can remove a follower.
      assert.equal((await asTess('delete from follows')).count, 0);
      assert.equal((await asMika('delete from follows where follower_id = $1', [jun])).count, 1);
    });

    test('cheers need a climb you can see, and count once', async () => {
      const cheer = (as, climb, kind = 'allez') =>
        as('insert into cheers (climb_id, kind) values ($1, $2)', [climb, kind]);
      await cheer(asJun, shared);
      await cheer(asJun, shared, 'fist');
      await assert.rejects(cheer(asJun, shared), /duplicate key/);
      await assert.rejects(cheer(asJun, secret), brokeRule);
      await assert.rejects(cheer(asTess, shared), brokeRule);
      await assert.rejects(cheer(asJun, shared, 'boo'), badValue);
      assert.equal((await asMika('select * from cheers')).rows.length, 2);
      assert.equal((await asTess('select * from cheers')).rows.length, 0);
      assert.equal((await asMika('delete from cheers')).count, 0);
      assert.equal((await asJun('delete from cheers')).count, 2);
    });

    test('a block hides both people from each other, whoever made it', async () => {
      const place = await addPlace(asJun, 'Jun’s gym');
      await addClimb(asJun, place, { shared: true });
      await follow(asMika, jun);
      await follow(asTess, mika);
      await asJun(`insert into cheers (climb_id, kind) values ($1, 'chalk')`, [shared]);
      await block(asMika, jun);

      assert.deepEqual(await ids(asMika, 'profiles'), [mika, tess].sort());
      assert.deepEqual(await ids(asJun, 'profiles'), [jun, tess].sort());
      assert.deepEqual(await ids(asMika, 'climbs'), [shared, secret].sort());
      assert.equal((await ids(asJun, 'climbs')).includes(shared), false);
      assert.deepEqual(await ids(asMika, 'cheers', 'person_id'), []);
      assert.deepEqual(await ids(asTess, 'cheers', 'person_id'), [jun]);
      assert.deepEqual(await ids(asJun, 'follows', 'followee_id'), []);
      await assert.rejects(follow(asJun, mika), brokeRule);
      await assert.rejects(follow(asMika, jun), brokeRule);
    });

    test('a block still hides climbs if a follow slips in at the same moment', async () => {
      await block(asMika, jun);
      await db.owner('insert into follows (follower_id, followee_id) values ($1, $2)', [jun, mika]);
      assert.deepEqual(await ids(asJun, 'climbs'), []);
      assert.deepEqual(await ids(asJun, 'places'), []);
    });

    test('a block is never shown to the person blocked', async () => {
      await block(asMika, jun);
      assert.deepEqual(await ids(asJun, 'blocks', 'blocker_id'), []);
      assert.deepEqual((await asJun('select * from blocked_people()')).rows, []);
      assert.equal((await asJun('delete from blocks')).count, 0);
      assert.deepEqual((await asMika('select handle from blocked_people()')).rows, [{ handle: 'jun' }]);
      await asMika('delete from blocks where blocked_id = $1', [jun]);
      assert.ok((await ids(asJun, 'profiles')).includes(mika));
      // Unblocking does not bring the follow back.
      assert.deepEqual(await ids(asJun, 'climbs'), []);
    });

    test('reports keep what was said, and nobody in the app can read them', async () => {
      const report = (as, person, climb) =>
        as(`insert into reports (person_id, climb_id, reason) values ($1, $2, 'offensive')`, [person, climb]);
      await report(asJun, mika, shared);
      await report(asJun, mika, null);
      await assert.rejects(report(asJun, mika, shared), /duplicate key/);
      await assert.rejects(report(asJun, mika, secret), /no such shared climb/);
      await assert.rejects(report(asTess, jun, shared), /no such shared climb/);
      await assert.rejects(report(asMika, mika, null), badValue);
      await assert.rejects(asJun('select * from reports'), denied);
      await assert.rejects(
        asJun(`insert into reports (person_id, reason, seen) values ($1, 'spam', '{}')`, [mika]),
        denied,
      );
      await block(asTess, mika);
      await report(asTess, mika, null);

      await asMika('delete from climbs where id = $1', [shared]);
      const { rows } = await db.server('select seen from reports where climb_id = $1', [shared]);
      assert.equal(rows[0].seen.caption, 'Calves are soup.');
      assert.equal(rows[0].seen.handle, 'mika');
    });

    test('deleting an account removes everything of theirs and nothing else', async () => {
      const place = await addPlace(asJun, 'Jun’s gym');
      const climb = await addClimb(asJun, place, { shared: true });
      await follow(asMika, jun);
      await asMika(`insert into cheers (climb_id, kind) values ($1, 'fist')`, [climb]);
      await asJun(`insert into cheers (climb_id, kind) values ($1, 'fist')`, [shared]);
      await asMika(`insert into reports (person_id, reason) values ($1, 'spam')`, [tess]);
      await asMika(`insert into reports (person_id, climb_id, reason) values ($1, $2, 'spam')`, [jun, climb]);
      await asJun(`insert into reports (person_id, reason) values ($1, 'spam')`, [mika]);
      await block(asMika, tess);
      await db.owner('delete from auth.users where id = $1', [mika]);

      const everything = {};
      for (const table of TABLES) everything[table] = (await db.server(`select * from ${table}`)).rows;
      assert.equal(JSON.stringify(everything).includes(mika), false);
      assert.deepEqual(everything.climbs.map((row) => row.id), [climb]);
      assert.deepEqual(everything.places.map((row) => row.id), [place]);
      assert.equal(everything.profiles.length, 2);
      assert.equal(everything.reports.length, 2);
    });

    test('uploading a climb again updates it instead of copying it', async () => {
      const place = await addPlace(asJun, 'Jun’s gym');
      const again = (as, id, placeId) =>
        as(
          `insert into climbs (id, place_id, climbed_at, grade_step_id, grade_label, difficulty,
             hold_color, shape_family, shape_seed, result, attempts)
           values ($1, $2, now(), 'a', 'Blue', 0.5, 'blue', 'jug', 1, 'sent', 9)
           on conflict (id) do update set attempts = excluded.attempts, person_id = excluded.person_id`,
          [id, placeId],
        );
      await again(asMika, secret, garage);
      const { rows } = await asMika('select attempts from climbs where id = $1', [secret]);
      assert.deepEqual(rows, [{ attempts: 9 }]);
      await assert.rejects(again(asJun, secret, place), brokeRule);
    });

    test('impossible climbs and places are turned away', async () => {
      const bad = [
        { result: 'flash', attempts: 2 },
        { result: 'sent', attempts: 1 },
        { result: 'failed' },
        { attempts: 0 },
        { attempts: 1000 },
        { difficulty: 1.5 },
        { hold_color: 'beige' },
        { styles: ['vibes'] },
        { caption: 'a'.repeat(281) },
        { caption: '' },
        { not_yet_at: '2026-12-01T00:00:00Z' },
        { not_yet_at: '2026-12-01T00:00:00Z', not_yet_attempts: 3 },
        { not_yet_at: '2026-12-01T00:00:00Z', not_yet_attempts: 2, result: 'project' },
      ];
      for (const change of bad) {
        await assert.rejects(addClimb(asMika, gym, change), /violates check|invalid input/, JSON.stringify(change));
      }
      await addClimb(asMika, gym, { not_yet_at: '2026-12-01T00:00:00Z', not_yet_attempts: 2 });
      await addClimb(asMika, gym, { result: 'flash', attempts: 1, styles: ['dyno', 'slab'], feel: 'harder' });

      const step = { id: 'a', label: 'Blue' };
      const badSteps = [
        null, {}, 'x', [], [step], Array(15).fill(step),
        [step, { id: 'b' }], [step, { id: 'b', label: ' ' }], [step, { id: 'b', label: 'a'.repeat(13) }],
        [step, 5], [step, null], [step, { ...step, colorId: 'beige' }], [step, { ...step, colorId: null }],
        [step, { ...step, extra: 'a'.repeat(5000) }],
      ];
      for (const value of badSteps) {
        await assert.rejects(
          asMika('update places set steps = $1::jsonb where id = $2', [JSON.stringify(value), gym]),
          badValue,
          JSON.stringify(value)?.slice(0, 80),
        );
      }
    });

    test('a place with climbs cannot be deleted by accident', async () => {
      await assert.rejects(asMika('delete from places where id = $1', [gym]), /climbs_own_place/);
    });

    test('the server sets when a climb changed, not the phone', async () => {
      await asMika(`update climbs set updated_at = '2099-01-01' where id = $1`, [shared]);
      const { rows } = await asMika('select updated_at > now() as future from climbs where id = $1', [shared]);
      assert.deepEqual(rows, [{ future: false }]);
    });
  });
}
