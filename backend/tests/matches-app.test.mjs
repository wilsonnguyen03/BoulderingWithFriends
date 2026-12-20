import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';

import { startDatabase } from './database.mjs';

// The app and the database each hold these lists. If the app gains a colour the database does
// not know, those climbs would fail to upload.
const app = (path) => readFileSync(new URL(`../../app/src/${path}`, import.meta.url), 'utf8');
const keysOf = (source, start) => {
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `${start} not found`);
  const block = source.slice(from, source.indexOf('\n}', from));
  return [...block.matchAll(/^ {2}(\w+):/gm)].map((match) => match[1]);
};

let db;
before(async () => (db = await startDatabase({ open: false })));
after(() => db.close());

const allowed = async (sql) => {
  const { rows } = await db.owner(sql);
  return [...rows[0].rule.matchAll(/'([^']+)'/g)].map((match) => match[1]);
};
const domain = (name) =>
  `select pg_get_constraintdef(oid) as rule from pg_constraint where contypid = 'public.${name}'::regtype`;
const column = (table, name) =>
  `select pg_get_constraintdef(oid) as rule from pg_constraint where conname = '${table}_${name}_check'`;

for (const [what, sql, path, start] of [
  ['colours', domain('hold_color'), 'theme.ts', 'export const holdColors'],
  ['hold shapes', domain('hold_family'), 'components/hold-shape.ts', 'const families'],
  ['styles', column('climbs', 'styles'), 'data/details.ts', 'export const climbStyles'],
]) {
  test(`${what} match the app`, async () => {
    await db.begin();
    const inDatabase = (await allowed(sql)).filter((value) => value !== '{}');
    await db.rollback();
    const inApp = keysOf(app(path), start);
    assert.ok(inApp.length > 5);
    assert.deepEqual([...inDatabase].sort(), inApp.sort());
  });
}
