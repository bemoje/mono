import type { DatabaseSync } from 'node:sqlite'
import type { Gate } from '../events/writtenEvent'
import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import { databaseExists } from './database'
import fs from 'node:fs'
import { inWriteTransaction } from './database'
import { isFailedGate } from '../gates/gateRuns'
import { isGateRunning } from '../gates/gateRuns'
import { isSamePath } from '../isSamePath'
import { withDatabase } from './database'

/** A run as it starts. */
export type GateStart = Omit<GateRun, 'seq' | 'endedAt' | 'exitCode'>

/**
 * Saves the start of a run and gives its number, in one transaction that first
 * deletes each run that is over and need not be kept, and then tells of each. A
 * failed run is kept until the next run in its checkout starts, as its log is.
 * Runs going on stay, also of the same checkout: agents on the dev branch run
 * gates in the main checkout at once. A run is a fact of what runs, as an
 * agent's activity is, not an event.
 */
export function saveGateStartAndPrune(
  mainCheckout: string,
  start: GateStart,
  isAlive: IsAlive,
  onPruned: (run: GateRun) => void = () => {}
): number {
  const pruned: GateRun[] = []
  const seq = withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      for (const run of selectRuns(db)) {
        if (!isKept(run, start, isAlive)) {
          db.prepare('DELETE FROM gate_runs WHERE seq = ?').run(run.seq)
          pruned.push(run)
        }
      }
      const inserted = db
        .prepare('INSERT INTO gate_runs (gate, branch, checkout, pid, started_at) VALUES (?, ?, ?, ?, ?)')
        .run(start.gate, start.branch ?? null, start.checkout, start.pid, start.startedAt)
      return Number(inserted.lastInsertRowid)
    })
  })
  pruned.forEach(onPruned)
  return seq
}

// A failed run of a checkout that is gone is not kept: no run starts there
// again
function isKept(run: GateRun, start: GateStart, isAlive: IsAlive): boolean {
  return isGateRunning(run, Date.parse(start.startedAt), isAlive)
    ? true
    : isFailedGate(run) && !isSamePath(run.checkout, start.checkout) && fs.existsSync(run.checkout)
}

/** Saves the end of the run `seq`: its exit code, none when a signal ended it. A run deleted since is left so. */
export function saveGateEnd(
  mainCheckout: string,
  seq: number,
  end: { readonly endedAt: string; readonly exitCode?: number }
): void {
  withDatabase(mainCheckout, (db) => {
    db.prepare('UPDATE gate_runs SET ended_at = ?, exit_code = ? WHERE seq = ?').run(
      end.endedAt,
      end.exitCode ?? null,
      seq
    )
  })
}

/** Every run, oldest first; none when there is no database. */
export function readGateRuns(mainCheckout: string): GateRun[] {
  return databaseExists(mainCheckout) ? withDatabase(mainCheckout, selectRuns) : []
}

/** The runs not ended, oldest first: those that may be running. */
export function readUnendedGateRuns(mainCheckout: string): GateRun[] {
  return readGateRuns(mainCheckout).filter((run) => {
    return run.endedAt === undefined
  })
}

function selectRuns(db: DatabaseSync): GateRun[] {
  return db.prepare('SELECT * FROM gate_runs ORDER BY seq').all().map(gateRunOfRow)
}

function gateRunOfRow(row: Record<string, unknown>): GateRun {
  return {
    seq: Number(row.seq),
    // The cast holds because a row is written only where a run starts, with
    // the name of a gate
    gate: String(row.gate) as Gate,
    ...(row.branch === null ? {} : { branch: String(row.branch) }),
    checkout: String(row.checkout),
    pid: Number(row.pid),
    startedAt: String(row.started_at),
    ...(row.ended_at === null ? {} : { endedAt: String(row.ended_at) }),
    ...(row.exit_code === null ? {} : { exitCode: Number(row.exit_code) }),
  }
}
