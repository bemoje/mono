import type { Clock } from '../waits/waitRuns'
import type { DatabaseSync } from 'node:sqlite'
import type { WaitRun } from '../waits/waitRuns'
import { databaseExists } from './database'
import { inWriteTransaction } from './database'
import { isWaitLasting } from '../waits/waitRuns'
import { withDatabase } from './database'

/**
 * Saves a wait that starts and gives its number, in one transaction that first deletes each that lasts no more. A wait
 * is a fact of what runs, as a gate run is, not an event.
 */
export function saveWaitAndPrune(mainCheckout: string, start: Omit<WaitRun, 'seq'>, clock: Clock): number {
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      for (const run of selectWaits(db)) {
        if (!isWaitLasting(run, clock)) {
          db.prepare('DELETE FROM waits WHERE seq = ?').run(run.seq)
        }
      }
      const inserted = db
        .prepare('INSERT INTO waits (target, checkout, pid, started_at, until_at) VALUES (?, ?, ?, ?, ?)')
        .run(start.target, start.checkout, start.pid, start.startedAt, start.untilAt)
      return Number(inserted.lastInsertRowid)
    })
  })
}

/** Deletes a wait that has ended. */
export function deleteWait(mainCheckout: string, seq: number): void {
  withDatabase(mainCheckout, (db) => {
    db.prepare('DELETE FROM waits WHERE seq = ?').run(seq)
  })
}

/** The waits that last, oldest first; none when there is no database. */
export function readLastingWaits(mainCheckout: string, clock: Clock): WaitRun[] {
  const waits = databaseExists(mainCheckout) ? withDatabase(mainCheckout, selectWaits) : []
  return waits.filter((run) => {
    return isWaitLasting(run, clock)
  })
}

function selectWaits(db: DatabaseSync): WaitRun[] {
  return db
    .prepare('SELECT * FROM waits ORDER BY seq')
    .all()
    .map((row) => {
      return {
        seq: Number(row.seq),
        target: String(row.target),
        checkout: String(row.checkout),
        pid: Number(row.pid),
        startedAt: String(row.started_at),
        untilAt: String(row.until_at),
      }
    })
}
