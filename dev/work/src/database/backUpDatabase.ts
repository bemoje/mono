import { BUSY_TIMEOUT_MS } from './database'
import { DatabaseSync } from 'node:sqlite'
import { STATE_DIRECTORY } from '../stateDirectory'
import { databaseExists } from './database'
import fs from 'node:fs'
import { resolveDatabaseFile } from './database'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'

/** The copy of the database, from the root of the main checkout. */
export const DATABASE_COPY_FILE = `${STATE_DIRECTORY}/work.backup.db`

/**
 * Writes a copy of the database for git to hold: the live file is written at any moment, and in parts (its
 * write-ahead log). The live one is only read, and the last copy stays until the new one is whole.
 *
 * @throws When one of them is behind a link that leads out of the main checkout.
 */
export function backUpDatabase(mainCheckout: string): void {
  if (!databaseExists(mainCheckout)) {
    return
  }
  const copy = resolveRemovable(mainCheckout, DATABASE_COPY_FILE)
  const unfinished = resolveRemovable(mainCheckout, `${DATABASE_COPY_FILE}.tmp`)
  // VACUUM INTO refuses a file that is there
  fs.rmSync(unfinished, { force: true })
  const db = new DatabaseSync(resolveDatabaseFile(mainCheckout), { readOnly: true })
  try {
    db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`)
    db.prepare('VACUUM INTO ?').run(unfinished)
  } finally {
    db.close()
  }
  fs.renameSync(unfinished, copy)
}
