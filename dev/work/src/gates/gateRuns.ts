import type { Gate } from '../events/writtenEvent'
import { hoursToMs } from '@bemoje/date/hoursToMs'
import { isSamePath } from '../isSamePath'
import path from 'node:path'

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

/** A run as the site gets it. */
export type SiteGateRun = {
  readonly gate: Gate
  readonly branch?: string
  /** From the main checkout, `/` between directories; `.` for it. */
  readonly checkout: string
  readonly startedAt: string
  readonly endedAt?: string
  readonly exitCode?: number
  /** Stopped, neither passed nor failed: ended by a signal, or its process gone before it ended. */
  readonly outcome: 'running' | 'passed' | 'failed' | 'stopped'
}

/** The gates as the site gets them. */
export type SiteGates = {
  /** Oldest first. */
  readonly running: readonly SiteGateRun[]
  /** The run that ended last, only when no run started after it ended. */
  readonly ended?: SiteGateRun
}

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

/**
 * What the site shows of the runs at the given moment: those running, and the one that ended last when nothing
 * started since.
 */
export function siteGatesOf(
  runs: readonly GateRun[],
  mainCheckout: string,
  at: {
    /** Milliseconds since 1970. */
    readonly now: number
    readonly isAlive: IsAlive
  }
): SiteGates {
  const shown = runs.map((run) => {
    return siteGateRunOf(run, mainCheckout, at)
  })
  const running = shown
    .filter((run) => {
      return run.outcome === 'running'
    })
    .toSorted(byStart)
  const ended = lastEnded(shown)
  const hasStartedSince = shown.some((run) => {
    return ended !== undefined && run.startedAt > ended.endedAt
  })
  return { running, ...(ended && !hasStartedSince ? { ended } : {}) }
}

type EndedSiteGateRun = SiteGateRun & { readonly endedAt: string }

function siteGateRunOf(
  run: GateRun,
  mainCheckout: string,
  at: { readonly now: number; readonly isAlive: IsAlive }
): SiteGateRun {
  const { gate, branch, startedAt, endedAt, exitCode } = run
  return {
    gate,
    ...(branch ? { branch } : {}),
    checkout: checkoutFromMain(run.checkout, mainCheckout),
    startedAt,
    ...(endedAt ? { endedAt } : {}),
    ...(exitCode === undefined ? {} : { exitCode }),
    outcome: outcomeOf(run, at),
  }
}

// One outside the main checkout is named by its directory, so that no absolute
// path goes to the site
function checkoutFromMain(checkout: string, mainCheckout: string): string {
  const relative = path.relative(mainCheckout, checkout)
  const isOutside = path.isAbsolute(relative) || relative.split(path.sep)[0] === '..'
  return (isOutside ? path.basename(checkout) : relative).replaceAll('\\', '/') || '.'
}

function outcomeOf(run: GateRun, at: { readonly now: number; readonly isAlive: IsAlive }): SiteGateRun['outcome'] {
  if (run.endedAt === undefined) {
    return isGateRunning(run, at.now, at.isAlive) ? 'running' : 'stopped'
  }
  if (run.exitCode === undefined) {
    return 'stopped'
  }
  return run.exitCode === 0 ? 'passed' : 'failed'
}

function byStart(one: SiteGateRun, other: SiteGateRun): number {
  return one.startedAt.localeCompare(other.startedAt)
}

function lastEnded(runs: readonly SiteGateRun[]): EndedSiteGateRun | undefined {
  return runs
    .filter((run): run is EndedSiteGateRun => {
      return run.endedAt !== undefined
    })
    .toSorted((one, other) => {
      return one.endedAt.localeCompare(other.endedAt)
    })
    .at(-1)
}
