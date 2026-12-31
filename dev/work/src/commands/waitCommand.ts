import type { WaitEnd } from '../waits/waitForEvent'
import { findMainCheckout } from '../git/mainCheckout'
import { hoursToMs } from '@bemoje/date/hoursToMs'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { isProcessAlive } from '../gates/processAlive'
import { readEvents } from '../database/eventsTable'
import { runGit } from '../git/runGit'
import { setTimeout as pause } from 'node:timers/promises'
import { waitForEvent } from '../waits/waitForEvent'
import { waitTargetNamed } from '../waits/waitTargets'

const LIMIT_PATTERN = /^(\d+(?:\.\d+)?)([smh])$/
const TO_MS_OF_UNIT = { s: secondsToMs, m: minutesToMs, h: hoursToMs } as const

/** The wait that the command line asks for, run in `cwd`. */
export async function waitAsAsked(
  asked: { readonly what: string; readonly name: string; readonly limit: string },
  cwd: string = process.cwd()
): Promise<WaitEnd> {
  const mainCheckout = findMainCheckout(cwd, runGit)
  return await waitForEvent(waitTargetNamed(asked, readEvents(mainCheckout)), {
    mainCheckout,
    checkout: runGit(['rev-parse', '--show-toplevel'], cwd).trim(),
    limit: asked.limit,
    limitMs: limitMsOf(asked.limit),
    now: Date.now,
    pause,
    isAlive: isProcessAlive,
    warn: (text) => {
      console.error(text)
    },
  })
}

function limitMsOf(limit: string): number {
  const [, number, unit] = LIMIT_PATTERN.exec(limit) ?? []
  if (!number) {
    throw new Error(`--limit ${limit} is not a number with s, m or h, such as 10m`)
  }
  // The cast holds because the pattern takes no other unit
  return TO_MS_OF_UNIT[unit as keyof typeof TO_MS_OF_UNIT](Number(number))
}
