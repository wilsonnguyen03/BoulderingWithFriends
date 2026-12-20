import { readdirSync, readFileSync } from 'node:fs';

import { PGlite } from '@electric-sql/pglite';

const migrations = new URL('../supabase/migrations/', import.meta.url);

/** The parts of a Supabase project the migrations rely on. Nothing here is uploaded. */
const supabase = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
  $$;
`;

/** How older projects start: everything new in public is open to everyone. */
const openDefaults = `
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

export async function startDatabase({ open }) {
  const db = new PGlite();
  await db.exec(supabase + (open ? openDefaults : ''));
  for (const file of readdirSync(migrations).sort()) {
    await db.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }

  const run = async (role, id, sql, values) => {
    await db.exec('savepoint before');
    try {
      await db.query(`select set_config('request.jwt.claims', $1, true)`, [
        id ? JSON.stringify({ sub: id }) : '',
      ]);
      await db.exec(`set local role ${role}`);
      const result = await db.query(sql, values);
      await db.exec('reset role');
      return { rows: result.rows, count: result.affectedRows ?? 0 };
    } catch (error) {
      await db.exec('rollback to savepoint before');
      throw error;
    }
  };

  return {
    /** Runs SQL the way the app would, signed in as this person. */
    as: (id) => (sql, values) => run('authenticated', id, sql, values),
    signedOut: (sql, values) => run('anon', null, sql, values),
    server: (sql, values) => run('service_role', null, sql, values),
    owner: (sql, values) => run('postgres', null, sql, values),
    begin: () => db.exec('begin'),
    rollback: () => db.exec('rollback'),
    close: () => db.close(),
  };
}
