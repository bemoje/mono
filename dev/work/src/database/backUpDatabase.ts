import { BUSY_TIMEOUT_MS } from './database'
import { DATABASE_FILE } from './database'
import { DatabaseSync } from 'node:sqlite'
import { STATE_FOLDER } from '../stateFolder'
import { databaseExists } from './database'
import fs from 'node:fs'
import path from 'node:path'

const COPY_FILE = `${STATE_FOLDER}/work.backup.db`

/**
 * Writes a copy of the database for git to hold: the live file is written at any moment, and in parts (its
 * write-ahead log). The live one is only read, and the last copy stays until the new one is whole.
 */
export function backUpDatabase(mainCheckout: string): void {
  if (!databaseExists(mainCheckout)) {
    return
  }
  const copy = path.join(mainCheckout, COPY_FILE)
  const unfinished = `${copy}.tmp`
  // VACUUM INTO refuses a file that is there
  fs.rmSync(unfinished, { force: true })
  const db = new DatabaseSync(path.join(mainCheckout, DATABASE_FILE), { readOnly: true })
  try {
    db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`)
    db.prepare('VACUUM INTO ?').run(unfinished)
  } finally {
    db.close()
  }
  fs.renameSync(unfinished, copy)
}
