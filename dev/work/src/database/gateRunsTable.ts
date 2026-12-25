/**
 * The table `gate_runs`: the runs of the gates, a row each, written by `yarn work gate` at its start and its end
 * (../commands/runGate.ts). A fact of what runs, as `live` is of an agent: not an event. A start deletes what the site
 * no longer needs, so the table holds the runs going on and the newest ended.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { Gate } from '../events/writtenEvent'
import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import { databaseExists } from './database'
import { inWriteTransaction } from './database'
import { isGateRunning } from '../gates/gateRuns'
import { withDatabase } from './database'

/** A run as it starts. */
export type GateStart = Omit<GateRun, 'seq' | 'endedAt' | 'exitCode'>

/**
 * Saves the start of a run and gives its `seq`, in one transaction that first deletes each run not running: ended,
 * or stopped. Runs going on stay, also of the same checkout: agents on `dev` run gates in the main checkout at once.
 */
export function saveGateStartAndPrune(mainCheckout: string, start: GateStart, isAlive: IsAlive): number {
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      const startedAtMs = Date.parse(start.startedAt)
      for (const run of selectRuns(db)) {
        if (!isGateRunning(run, startedAtMs, isAlive)) {
          db.prepare('DELETE FROM gate_runs WHERE seq = ?').run(run.seq)
        }
      }
      const inserted = db
        .prepare('INSERT INTO gate_runs (gate, branch, checkout, pid, started_at) VALUES (?, ?, ?, ?, ?)')
        .run(start.gate, start.branch ?? null, start.checkout, start.pid, start.startedAt)
      return Number(inserted.lastInsertRowid)
    })
  })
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
    // The cast holds because only `saveGateStartAndPrune` writes a row, of a `Gate`
    gate: String(row.gate) as Gate,
    ...(row.branch === null ? {} : { branch: String(row.branch) }),
    checkout: String(row.checkout),
    pid: Number(row.pid),
    startedAt: String(row.started_at),
    ...(row.ended_at === null ? {} : { endedAt: String(row.ended_at) }),
    ...(row.exit_code === null ? {} : { exitCode: Number(row.exit_code) }),
  }
}
