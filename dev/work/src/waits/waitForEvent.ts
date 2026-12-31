import type { Clock } from './waitRuns'
import type { IsAlive } from '../gates/gateRuns'
import type { WaitLook } from './lookAtWait'
import type { WaitTarget } from './waitTargets'
import { deleteWait } from '../database/waitsTable'
import { lookAtWait } from './lookAtWait'
import { readWaitSources } from './readWaitSources'
import { saveWaitAndPrune } from '../database/waitsTable'
import { toError } from '@bemoje/fn/toError'
import { waitTargetText } from './waitTargets'

// It reads the database twice a second
const LOOK_EVERY_MS = 500
const EXIT_CODE_OF_STATE = { happened: 0, never: 1, waiting: 3 } as const

/** How a wait ended: the line to print and the exit code. */
export type WaitEnd = { readonly exitCode: 0 | 1 | 3; readonly say: string }

/** Where and how long a wait runs, and by what clock. */
export type WaitHow = {
  readonly mainCheckout: string
  /** The checkout it runs in, absolute. */
  readonly checkout: string
  /** As it was given, such as `10m`. */
  readonly limit: string
  readonly limitMs: number
  /** Milliseconds since 1970. */
  readonly now: () => number
  readonly pause: (ms: number) => Promise<unknown>
  readonly isAlive: IsAlive
  readonly warn: (text: string) => void
}

/**
 * Returns the moment what `target` names happens, at once when it has, or when it can no longer happen, or past the
 * limit. While it waits it is recorded, so it shows with the agent that waits.
 */
export async function waitForEvent(target: WaitTarget, how: WaitHow): Promise<WaitEnd> {
  const untilMs = how.now() + how.limitMs
  let seq: number | undefined
  let look: WaitLook | undefined
  try {
    for (;;) {
      const clock: Clock = { now: how.now(), isAlive: how.isAlive }
      look = lookAtWait(target, readWaitSources(how.mainCheckout, clock), look?.watched)
      if (look.state !== 'waiting' || clock.now >= untilMs) {
        return endOf(look, how.limit)
      }
      seq ??= recordedOrWarned(target, untilMs, how)
      await how.pause(Math.min(LOOK_EVERY_MS, untilMs - clock.now))
    }
  } finally {
    if (seq !== undefined) {
      deletedOrWarned(seq, how)
    }
  }
}

// A record left behind ends with this process, and what the wait saw stands
function deletedOrWarned(seq: number, how: WaitHow): void {
  try {
    deleteWait(how.mainCheckout, seq)
  } catch (error) {
    how.warn(`The record of the wait is not removed: ${toError(error).message}`)
  }
}

function endOf({ state, say }: WaitLook, limit: string): WaitEnd {
  const text = state === 'waiting' ? `still waiting after ${limit}: ${say}` : say
  return { exitCode: EXIT_CODE_OF_STATE[state], say: text }
}

// None when it throws: the wait goes on unrecorded
function recordedOrWarned(target: WaitTarget, untilMs: number, how: WaitHow): number | undefined {
  try {
    const start = {
      target: waitTargetText(target),
      checkout: how.checkout,
      pid: process.pid,
      startedAt: new Date(how.now()).toISOString(),
      untilAt: new Date(untilMs).toISOString(),
    }
    return saveWaitAndPrune(how.mainCheckout, start, { now: how.now(), isAlive: how.isAlive })
  } catch (error) {
    how.warn(`The wait is not recorded: ${toError(error).message}`)
    return undefined
  }
}
