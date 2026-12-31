import type { DatabaseSync } from 'node:sqlite'
import type { Gate } from '../events/writtenEvent'
import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import { byGateEnd } from '../gates/gateRuns'
import { databaseExists } from './database'
import fs from 'node:fs'
import { inWriteTransaction } from './database'
import { isFailedGate } from '../gates/gateRuns'
import { isGateRunning } from '../gates/gateRuns'
import { isSamePath } from '../isSamePath'
import { withDatabase } from './database'

/** A run as it starts. */
export type GateStart = Omit<GateRun, 'seq' | 'endedAt' | 'exitCode' | 'tree'>

/**
 * Saves the start of a run and gives its number, in one transaction that first
 * deletes each run that is over and need not be kept, and then tells of each one
 * whose log need not be kept. Of every other checkout that is there, a failed
 * run is kept, as its log is, and the run that ended last, for who
 * waits on the gate to be told how it ended. Runs going on stay, also of the
 * same checkout: agents on the dev branch run gates in the main checkout at
 * once. A run is a fact of what runs, as an agent's activity is, not an event.
 */
export function saveGateStartAndPrune(
  mainCheckout: string,
  start: GateStart,
  isAlive: IsAlive,
  onLogLeft: (run: GateRun) => void = () => {}
): number {
  const left: GateRun[] = []
  const seq = withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      left.push(...pruneRuns(db, start, isAlive))
      const inserted = db
        .prepare('INSERT INTO gate_runs (gate, branch, checkout, pid, started_at) VALUES (?, ?, ?, ?, ?)')
        .run(start.gate, start.branch ?? null, start.checkout, start.pid, start.startedAt)
      return Number(inserted.lastInsertRowid)
    })
  })
  left.forEach(onLogLeft)
  return seq
}

// Deletes the runs not to be kept, and gives those whose log is not to be: no
// run starts again in a checkout that is gone
function pruneRuns(db: DatabaseSync, start: GateStart, isAlive: IsAlive): GateRun[] {
  const startedAtMs = Date.parse(start.startedAt)
  const over = selectRuns(db).filter((run) => {
    return !isGateRunning(run, startedAtMs, isAlive)
  })
  const newestByCheckout = new Map(
    over.toSorted(byGateEnd).map((run) => {
      return [run.checkout, run] as const
    })
  )
  const isOfAnother = (run: GateRun) => {
    return !isSamePath(run.checkout, start.checkout) && fs.existsSync(run.checkout)
  }
  const logLeft = over.filter((run) => {
    return !(isFailedGate(run) && isOfAnother(run))
  })
  for (const run of logLeft) {
    if (newestByCheckout.get(run.checkout) !== run || !isOfAnother(run)) {
      db.prepare('DELETE FROM gate_runs WHERE seq = ?').run(run.seq)
    }
  }
  return logLeft
}

/**
 * Saves the end of the run `seq`: its exit code, none when a signal ended it, and the tree it ended on. A run deleted
 * since is left so.
 */
export function saveGateEnd(
  mainCheckout: string,
  seq: number,
  end: Pick<GateRun, 'exitCode' | 'tree'> & { readonly endedAt: string }
): void {
  withDatabase(mainCheckout, (db) => {
    db.prepare('UPDATE gate_runs SET ended_at = ?, exit_code = ?, tree = ? WHERE seq = ?').run(
      end.endedAt,
      end.exitCode ?? null,
      end.tree ?? null,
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

function gateRunOfRow(row: Readonly<Record<string, unknown>>): GateRun {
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
    ...(row.tree === null ? {} : { tree: String(row.tree) }),
  }
}
