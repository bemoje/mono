/**
 * The database of the work, `.work/work.db` in the main checkout: SQLite, through node's own
 * `node:sqlite`. The commands, the hooks and the server each open it, do one thing and close it, so several write at
 * once: the journal is a write-ahead log, a writer waits for another up to five seconds, and what belongs together is
 * one transaction.
 */
import { DatabaseSync } from 'node:sqlite'
import { WORK_DIR } from '../pieces/workNames'
import fs from 'node:fs'
import path from 'node:path'
import { toError } from '@bemoje/object/toError'

export const WORK_DB = `${WORK_DIR}/work.db`

const BUSY_TIMEOUT_MS = 5000

const TABLES = `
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
`

/** Whether the main checkout has a database yet: a reader makes none. */
export function hasWorkDb(main: string): boolean {
  return fs.existsSync(path.join(main, WORK_DB))
}

/** Opens the database of the main checkout, its tables made when they are not there, gives it to `work`, and closes it. */
export function withWorkDb<T>(main: string, work: (db: DatabaseSync) => T): T {
  fs.mkdirSync(path.join(main, WORK_DIR), { recursive: true })
  const db = new DatabaseSync(path.join(main, WORK_DB))
  try {
    db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}; PRAGMA journal_mode = WAL;`)
    db.exec(TABLES)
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

/** The number the counter `name` gives next, or `atLeast` when that is higher; nothing is taken. */
export function nextNumber(db: DatabaseSync, name: string, atLeast: number): number {
  const row = db.prepare('SELECT next FROM counters WHERE name = ?').get(name)
  return Math.max(typeof row?.next === 'number' ? row.next : 1, atLeast)
}

/**
 * Takes `count` numbers of the counter `name`, in a write transaction: the first is the counter's next, or `atLeast`
 * when that is higher (the counter is new, or behind what is already used). Never one given before.
 */
export function takeNumbers(db: DatabaseSync, name: string, take: { count: number; atLeast: number }): number {
  const first = nextNumber(db, name, take.atLeast)
  db.prepare(
    'INSERT INTO counters (name, next) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET next = excluded.next'
  ).run(name, first + take.count)
  return first
}
