import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

/** Rows to write, by key. `null` removes the row. */
export type Changes = Map<string, string | null>;

let opened: SQLiteDatabase | undefined;

function database() {
  if (opened) return opened;
  const db = openDatabaseSync('bouldr.db');
  // WAL with NORMAL keeps each save to a millisecond or so, and still survives the app being killed.
  db.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    CREATE TABLE IF NOT EXISTS saved (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  `);
  opened = db;
  return db;
}

export function readRows(): Map<string, string> {
  const rows = database().getAllSync<{ key: string; value: string }>('SELECT key, value FROM saved');
  return new Map(rows.map(({ key, value }) => [key, value]));
}

/** All of the changes are saved, or none of them. Throws when they could not be. */
export function writeRows(changes: Changes) {
  const db = database();
  db.withTransactionSync(() => {
    for (const [key, value] of changes) {
      if (value === null) db.runSync('DELETE FROM saved WHERE key = ?', key);
      else db.runSync('INSERT OR REPLACE INTO saved (key, value) VALUES (?, ?)', key, value);
    }
  });
}

export function eraseRows() {
  database().runSync('DELETE FROM saved');
}
