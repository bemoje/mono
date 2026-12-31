import type { IsAlive } from '../gates/gateRuns'
import { minutesToMs } from '@bemoje/date/minutesToMs'

// How long past its limit a wait may take to end. A pid that is gone is soon
// another process's on Windows, so a wait is not one for ever
const END_GRACE_MS = minutesToMs(1)

/** What tells whether what was recorded still runs: the time, and which processes are alive. */
export type Clock = {
  /** Milliseconds since 1970. */
  readonly now: number
  readonly isAlive: IsAlive
}

/** A wait while it lasts, as its row holds it. */
export type WaitRun = {
  readonly seq: number
  /** As `gate w-1-laws`. */
  readonly target: string
  /** The absolute path of the checkout it runs in. */
  readonly checkout: string
  readonly pid: number
  readonly startedAt: string
  /** When its limit is up. */
  readonly untilAt: string
}

/** Whether a wait still lasts: its process is alive, and its limit is not long past. */
export function isWaitLasting(run: WaitRun, clock: Clock): boolean {
  return clock.now < Date.parse(run.untilAt) + END_GRACE_MS && clock.isAlive(run.pid)
}
