/**
 * Which gate runs, and how the newest ended: decided here alone, of the rows `yarn work gate` writes
 * (../database/gateRunsTable.ts), for the site and its change stream. Pure.
 *
 * - A run is running while it has not ended, its process is alive, and it started less than `GATE_RUN_MAX_MS` ago.
 * - It is stopped when it ended by a signal, or is no longer running without having ended: neither passed nor failed.
 */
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
  /** The process of `yarn work gate`. */
  readonly pid: number
  readonly startedAt: string
  readonly endedAt?: string
  /** None with `endedAt`: ended by a signal. */
  readonly exitCode?: number
}

/** Whether the process of a pid is alive. */
export type IsAlive = (pid: number) => boolean

/** A run as the site gets it. */
export type SiteGateRun = {
  readonly gate: Gate
  readonly branch?: string
  /** From the main checkout, `/` between folders; `.` for it. */
  readonly checkout: string
  readonly startedAt: string
  readonly endedAt?: string
  readonly exitCode?: number
  /** Stopped: ended by a signal, or its process gone before it ended. */
  readonly outcome: 'running' | 'passed' | 'failed' | 'stopped'
}

/** The gates as the site gets them. */
export type SiteGates = {
  /** Oldest first. */
  readonly running: readonly SiteGateRun[]
  /** The run that ended last, only when no run started after it ended. */
  readonly ended?: SiteGateRun
}

/**
 * Whether a run is running at `now`: as the module's head says.
 *
 * @param now - Milliseconds since 1970.
 */
export function isGateRunning(run: GateRun, now: number, isAlive: IsAlive): boolean {
  const isYoung = now - Date.parse(run.startedAt) < GATE_RUN_MAX_MS
  return run.endedAt === undefined && isYoung && isAlive(run.pid)
}

/**
 * Whether a gate starting in `checkout` at `now` deletes a run: one that is not running, and any of the same checkout,
 * which runs one gate at a time, so a run of it not ended was killed.
 *
 * @param now - Milliseconds since 1970.
 */
export function isClearedAtStart(
  run: GateRun,
  start: { readonly checkout: string; readonly now: number },
  isAlive: IsAlive
): boolean {
  return isSamePath(run.checkout, start.checkout) || !isGateRunning(run, start.now, isAlive)
}

/**
 * What the site shows of the runs at `now`: those running, and the one that ended last when nothing started since.
 *
 * @param now - Milliseconds since 1970.
 */
export function siteGatesOf(
  runs: readonly GateRun[],
  mainCheckout: string,
  at: { readonly now: number; readonly isAlive: IsAlive }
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
    checkout: path.relative(mainCheckout, run.checkout).replaceAll('\\', '/') || '.',
    startedAt,
    ...(endedAt ? { endedAt } : {}),
    ...(exitCode === undefined ? {} : { exitCode }),
    outcome: outcomeOf(run, at),
  }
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
