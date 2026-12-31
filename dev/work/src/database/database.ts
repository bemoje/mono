import { DatabaseSync } from 'node:sqlite'
import { STATE_DIRECTORY } from '../stateDirectory'
import fs from 'node:fs'
import path from 'node:path'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { toError } from '@bemoje/fn/toError'

/**
 * The database file, relative to the main checkout. Only the database code opens
 * it: one file a table.
 */
export const DATABASE_FILE = `${STATE_DIRECTORY}/work.db`

// What the engine writes beside the file, by what it adds to the name
const ENDS_BESIDE_DATABASE = ['-journal', '-shm', '-wal'] as const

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
  CREATE TABLE IF NOT EXISTS agent_messages (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    agent TEXT NOT NULL,
    text TEXT NOT NULL,
    at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS agent_messages_by_agent ON agent_messages (agent, seq);
  CREATE TABLE IF NOT EXISTS gate_runs (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    gate TEXT NOT NULL,
    branch TEXT,
    checkout TEXT NOT NULL,
    pid INTEGER NOT NULL,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    exit_code INTEGER,
    tree TEXT
  );
  CREATE TABLE IF NOT EXISTS waits (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    target TEXT NOT NULL,
    checkout TEXT NOT NULL,
    pid INTEGER NOT NULL,
    started_at TEXT NOT NULL,
    until_at TEXT NOT NULL
  );
`

/**
 * The path to open the database by, also to read it only: its log may be written then too.
 *
 * @throws When the database, or what is written beside it, is a link, or behind one, that leads out of the main
 *   checkout or to nothing.
 */
export function resolveDatabaseFile(mainCheckout: string): string {
  for (const end of ENDS_BESIDE_DATABASE) {
    resolveWritable(mainCheckout, `${DATABASE_FILE}${end}`)
  }
  return resolveWritable(mainCheckout, DATABASE_FILE)
}

/** Whether the main checkout has a database yet: a reader makes none. */
export function databaseExists(mainCheckout: string): boolean {
  return fs.existsSync(path.join(mainCheckout, DATABASE_FILE))
}

/**
 * Opens the database of the main checkout, gives it to `work`, and closes it.
 * Makes the directory and the tables when they are not there. The commands, the
 * hooks and the server each do one thing with it and close it, so several write
 * at once: the journal is a write-ahead log, a writer waits for another, and
 * what belongs together is one transaction.
 *
 * @throws When it is behind a link that leads out of the main checkout.
 */
export function withDatabase<T>(mainCheckout: string, work: (db: DatabaseSync) => T): T {
  fs.mkdirSync(resolveWritable(mainCheckout, STATE_DIRECTORY), { recursive: true })
  const db = new DatabaseSync(resolveDatabaseFile(mainCheckout))
  try {
    db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}; PRAGMA journal_mode = WAL;`)
    db.exec(CREATE_TABLES)
    addMissingColumns(db)
    return work(db)
  } finally {
    db.close()
  }
}

// A table that is there is not made anew when it lacks a column. Asked again
// under the write lock, as another may add it in between
function addMissingColumns(db: DatabaseSync): void {
  const hasTree = () => {
    return db
      .prepare('PRAGMA table_info(gate_runs)')
      .all()
      .some((column) => {
        return column.name === 'tree'
      })
  }
  if (!hasTree()) {
    inWriteTransaction(db, () => {
      if (!hasTree()) {
        db.exec('ALTER TABLE gate_runs ADD COLUMN tree TEXT')
      }
    })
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
