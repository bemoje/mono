/**
 * The database of the work, `.work/work.db` in the main checkout: SQLite, through node's own
 * `node:sqlite`. The commands, the hooks and the server each open it, do one thing and close it, so several write at
 * once: the journal is a write-ahead log, a writer waits for another up to `BUSY_TIMEOUT_MS`, and what belongs together is
 * one transaction. Only this folder opens it: one file a table.
 */
import { DatabaseSync } from 'node:sqlite'
import { STATE_FOLDER } from '../stateFolder'
import fs from 'node:fs'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

/** The database file, relative to the main checkout. */
export const DATABASE_FILE = `${STATE_FOLDER}/work.db`

/** How long one that waits for another's write waits. */
export const BUSY_TIMEOUT_MS = 5000

const CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    body TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS counters (
    name TEXT PRIMARY KEY,
    next INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS live (
    agent TEXT PRIMARY KEY,
    entry TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS told (
    session TEXT PRIMARY KEY,
    seq INTEGER NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS agent_texts (
    agent TEXT PRIMARY KEY,
    brief TEXT,
    report TEXT,
    at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS agent_dids (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    agent TEXT NOT NULL,
    what TEXT NOT NULL,
    at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS agent_dids_by_agent ON agent_dids (agent, seq);
  CREATE TABLE IF NOT EXISTS gate_runs (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    gate TEXT NOT NULL,
    branch TEXT,
    checkout TEXT NOT NULL,
    pid INTEGER NOT NULL,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    exit_code INTEGER
  );
  CREATE TABLE IF NOT EXISTS site_runs (
    port INTEGER PRIMARY KEY,
    pid INTEGER NOT NULL
  );
`

/** Whether the main checkout has a database yet: a reader makes none. */
export function databaseExists(mainCheckout: string): boolean {
  return fs.existsSync(path.join(mainCheckout, DATABASE_FILE))
}

/**
 * Opens the database of the main checkout, gives it to `work`, and closes it. Makes the folder and the tables when
 * they are not there.
 */
export function withDatabase<T>(mainCheckout: string, work: (db: DatabaseSync) => T): T {
  fs.mkdirSync(path.join(mainCheckout, STATE_FOLDER), { recursive: true })
  const db = new DatabaseSync(path.join(mainCheckout, DATABASE_FILE))
  try {
    db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}; PRAGMA journal_mode = WAL;`)
    db.exec(CREATE_TABLES)
    return work(db)
  } finally {
    db.close()
  }
}

/**
 * Runs `work` as one transaction that holds the write lock from its start: what it reads is what it writes on. It is
 * undone when `work` throws.
 */
export function inWriteTransaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw toError(error)
  }
}
