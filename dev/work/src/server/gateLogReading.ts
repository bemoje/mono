import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import type { SiteGateLog } from './siteFacts'
import type { SiteGateLog as SiteRunLog } from './siteTypes'
import { hasGateLog } from '../gates/gateLogs'
import { isFailedGate } from '../gates/gateRuns'
import { isGateRunning } from '../gates/gateRuns'
import fs from 'node:fs'
import { gateLogName } from '../gates/gateLogs'
import { isObject } from '@bemoje/is/isObject'
import { newestFailedGate } from '../gates/gateLogs'
import { newestRunningGate } from '../gates/gateLogs'
import { readEvents } from '../database/eventsTable'
import { readGateRuns } from '../database/gateRunsTable'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { unlessGone } from '../unlessGone'
import { worksOf } from '../works/works'

// The most one answer reads: a longer log comes in several
const CHUNK_MAX_BYTES = 256 * 1024
// What a page that opens a log gets of it first: its end
const TAIL_BYTES = 16 * 1024
const NEWLINE = 0x0a
const NOT_A_POINT = 'point is not one this server gave'
const UTF8_LONGEST = 4
const UTF8_CONTINUATION = 0b1000_0000
const UTF8_CONTINUATION_MASK = 0b1100_0000
const UTF8_LEADS = [
  { from: 0b1111_0000, length: 4 },
  { from: 0b1110_0000, length: 3 },
  { from: 0b1100_0000, length: 2 },
]

// What the page gave back: the log it was reading, and how far it got
type Point = { readonly log: string; readonly offset: number }

function pointText(point: Point): string {
  return Buffer.from(JSON.stringify(point)).toString('base64url')
}

function pointOf(text: string): Point {
  const parsed = parsedPoint(text)
  if (!isObject(parsed) || typeof parsed.log !== 'string' || !isOffset(parsed.offset)) {
    throw new Error(NOT_A_POINT)
  }
  return { log: parsed.log, offset: parsed.offset }
}

function parsedPoint(text: string): unknown {
  try {
    return JSON.parse(Buffer.from(text, 'base64url').toString('utf8'))
  } catch {
    return undefined
  }
}

function isOffset(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

// The length of `bytes` up to the last whole UTF-8 character
function wholeCharactersLength(bytes: Buffer): number {
  for (let back = 1; back <= Math.min(UTF8_LONGEST - 1, bytes.length); back++) {
    const byte = bytes[bytes.length - back]!
    if ((byte & UTF8_CONTINUATION_MASK) !== UTF8_CONTINUATION) {
      const needed = UTF8_LEADS.find((lead) => {
        return byte >= lead.from
      })?.length
      return needed !== undefined && needed > back ? bytes.length - back : bytes.length
    }
  }
  return bytes.length
}

// The bytes of the log from `offset`; none when it was deleted since it was
// found
function bytesFrom(file: string, offset: number): Buffer {
  const descriptor = unlessGone(() => {
    return fs.openSync(file, 'r')
  })
  if (descriptor === undefined) {
    return Buffer.alloc(0)
  }
  try {
    const bytes = Buffer.alloc(CHUNK_MAX_BYTES)
    return bytes.subarray(0, fs.readSync(descriptor, bytes, 0, bytes.length, offset))
  } finally {
    fs.closeSync(descriptor)
  }
}

// Where the end of a log starts: at a line's start when the end holds one, else
// at a character's
function tailStartOf(file: string): number {
  const size = unlessGone(() => {
    return fs.statSync(file).size
  })
  if (size === undefined || size <= TAIL_BYTES) {
    return 0
  }
  const start = size - TAIL_BYTES
  const bytes = bytesFrom(file, start)
  const newline = bytes.indexOf(NEWLINE)
  if (newline !== -1 && newline + 1 < bytes.length) {
    return start + newline + 1
  }
  const lead = bytes.findIndex((byte) => {
    return (byte & UTF8_CONTINUATION_MASK) !== UTF8_CONTINUATION
  })
  return start + Math.max(0, lead)
}

// The run of `seq`, when it goes on or failed
function loggedRun(
  mainCheckout: string,
  seq: number,
  at: { readonly now: number; readonly isAlive: IsAlive }
): { run: GateRun; outcome: 'running' | 'failed' } | undefined {
  const run = readGateRuns(mainCheckout).find((one) => {
    return one.seq === seq
  })
  if (!run) {
    return undefined
  }
  if (isGateRunning(run, at.now, at.isAlive)) {
    return { run, outcome: 'running' }
  }
  return isFailedGate(run) ? { run, outcome: 'failed' } : undefined
}

/**
 * The log of the run `seq` from `point`: the text on from there, or its end when there is no point or it is of another
 * log. Not found once the run passed or was stopped: its log is gone. The run is found by its row, and the log it opens
 * is the one that row names, so no request names a file.
 *
 * @throws When `point` is none that this gave.
 */
export function gateLogOfRun(
  mainCheckout: string,
  seq: number,
  point: string | undefined,
  at: { readonly now: number; readonly isAlive: IsAlive }
): SiteRunLog {
  const asked = point === undefined ? undefined : pointOf(point)
  const found = loggedRun(mainCheckout, seq, at)
  if (!found || !hasGateLog(mainCheckout, found.run)) {
    return { isFound: false }
  }
  const log = gateLogName(found.run)
  const continued = asked?.log === log ? asked : undefined
  const file = resolveWritable(mainCheckout, log)
  const offset = continued?.offset ?? tailStartOf(file)
  const bytes = bytesFrom(file, offset)
  const read = bytes.subarray(0, wholeCharactersLength(bytes))
  return {
    isFound: true,
    outcome: found.outcome,
    text: read.toString('utf8'),
    isAnew: continued === undefined,
    point: pointText({ log, offset: offset + read.length }),
  }
}

// The run whose log is shown: the newest going on, else the newest failed
function shownRun(
  mainCheckout: string,
  at: { readonly now: number; readonly isAlive: IsAlive }
): { run: GateRun; isRunning: boolean } | undefined {
  const runs = readGateRuns(mainCheckout)
  const running = newestRunningGate(mainCheckout, runs, at)
  const run = running ?? newestFailedGate(mainCheckout, runs)
  return run ? { run, isRunning: run === running } : undefined
}

// The open work whose branch a run is on
function workOfRun(mainCheckout: string, run: GateRun): string | undefined {
  return worksOf(readEvents(mainCheckout)).find((work) => {
    return !work.closed && work.handle === run.branch
  })?.handle
}

/**
 * The log of the gate that runs now in `mainCheckout`, or of the newest failed one, from `point`: the text on from there,
 * or from its start when the point is of another log than this.
 *
 * Nothing is kept on the server: a request carries the point the last answer gave, and the run is found in the database.
 * A point is only compared with the log found, never opened, so no request names a file. The text is given up to a whole
 * character: what is cut at the end of a read waits for the next.
 *
 * @throws When `point` is none that this gave.
 */
export function gateLogAfter(
  mainCheckout: string,
  point: string | undefined,
  at: { readonly now: number; readonly isAlive: IsAlive }
): SiteGateLog {
  const asked = point === undefined ? undefined : pointOf(point)
  const shown = shownRun(mainCheckout, at)
  if (!shown) {
    return { isFound: false }
  }
  const { run, isRunning } = shown
  const log = gateLogName(run)
  const continued = asked?.log === log ? asked : undefined
  const offset = continued?.offset ?? 0
  const bytes = bytesFrom(resolveWritable(mainCheckout, log), offset)
  const read = bytes.subarray(0, wholeCharactersLength(bytes))
  const work = workOfRun(mainCheckout, run)
  return {
    isFound: true,
    path: log,
    gate: run.gate,
    isRunning,
    ...(work ? { handle: work } : {}),
    text: read.toString('utf8'),
    isAnew: continued === undefined,
    point: pointText({ log, offset: offset + read.length }),
  }
}
