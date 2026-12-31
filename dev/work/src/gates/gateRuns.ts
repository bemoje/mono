import type { Gate } from '../events/writtenEvent'
import { hoursToMs } from '@bemoje/date/hoursToMs'
import { isSamePath } from '../isSamePath'

/**
 * A run older than this is not running, whatever its process: Windows soon gives a pid that is gone to another process,
 * which would keep a gate killed by force running for ever.
 */
export const GATE_RUN_MAX_MS = hoursToMs(2)

/** A run of a gate, as its row holds it. */
export type GateRun = {
  readonly seq: number
  readonly gate: Gate
  /** None on a detached HEAD. */
  readonly branch?: string
  /** The absolute path of the checkout it runs in. */
  readonly checkout: string
  /** The process that started the run and waits for its end. */
  readonly pid: number
  readonly startedAt: string
  readonly endedAt?: string
  /** None for an ended run: it ended by a signal. */
  readonly exitCode?: number
  /** The tree of the checkout when the run passed or failed; none when git could not say it. */
  readonly tree?: string
}

/** Whether the process of a pid is alive. */
export type IsAlive = (pid: number) => boolean

/** A run the page of the site shows: one going on, or one that failed. */
export type ShownGateRun = { readonly run: GateRun; readonly outcome: 'running' | 'failed' }

/**
 * The runs going on, and those that failed with no run started in their checkout since: the failed first, then the
 * running, each in the order started.
 */
export function shownGateRuns(
  runs: readonly GateRun[],
  at: {
    /** Milliseconds since 1970. */
    readonly now: number
    readonly isAlive: IsAlive
  }
): ShownGateRun[] {
  const isStartedSince = (failed: GateRun) => {
    return runs.some((other) => {
      return (
        other.seq !== failed.seq &&
        isSamePath(other.checkout, failed.checkout) &&
        other.startedAt >= (failed.endedAt ?? failed.startedAt)
      )
    })
  }
  return runs
    .toSorted((one, other) => {
      return one.startedAt.localeCompare(other.startedAt)
    })
    .flatMap((run): ShownGateRun[] => {
      if (isGateRunning(run, at.now, at.isAlive)) {
        return [{ run, outcome: 'running' }]
      }
      return isFailedGate(run) && !isStartedSince(run) ? [{ run, outcome: 'failed' }] : []
    })
    .toSorted((one, other) => {
      return Number(one.outcome === 'running') - Number(other.outcome === 'running')
    })
}

/** Whether a run is running at `now`: it has not ended, its process is alive, and it did not start too long ago. */
export function isGateRunning(
  run: GateRun,
  /** Milliseconds since 1970. */
  now: number,
  isAlive: IsAlive
): boolean {
  const isYoung = now - Date.parse(run.startedAt) < GATE_RUN_MAX_MS
  return run.endedAt === undefined && isYoung && isAlive(run.pid)
}

/** Orders runs by when they ended, one that never said so by when it started. */
export function byGateEnd(one: GateRun, other: GateRun): number {
  return (one.endedAt ?? one.startedAt).localeCompare(other.endedAt ?? other.startedAt)
}

/** Whether a run ended with an exit code other than 0: not passed, and not stopped. */
export function isFailedGate(run: GateRun): boolean {
  return run.endedAt !== undefined && run.exitCode !== undefined && run.exitCode !== 0
}
