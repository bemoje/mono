/**
 * The newest gate log as the site follows it, with nothing kept on the server: a request carries the `point` the last
 * answer gave, the server finds the newest log itself, and reads from there. A point is only compared with the log
 * found, never opened, so no request names a file. The text is given with the terminal's escape codes stripped, and
 * only up to a whole character and a whole code: what is cut at the end of a read waits for the next.
 */
import path from 'node:path'
import { isObject } from '@bemoje/is/isObject'
import { stripVTControlCharacters } from 'node:util'
import { DONE_FOLDER_NAME } from '../commands/gateLog'
import { TAIL_LENGTH } from '../commands/gateLog'
import { bytesAdded } from '../commands/gateLog'
import { isSameLogMoved } from '../commands/gateLog'
import { isWrittenAnew } from '../commands/gateLog'
import { modifiedAt } from '../commands/gateLog'
import { newestGateLog } from '../commands/gateLog'
import { readBytes } from '../commands/gateLog'
import type { ReadPoint } from '../commands/gateLog'
import { shownPath } from '../commands/gateLog'
import { sizeOf } from '../commands/gateLog'
import type { SiteGateLog } from './siteFacts'
import { STATE_FOLDER } from '../stateFolder'

/** The most one answer reads: a longer log comes in several. */
const CHUNK_MAX_BYTES = 256 * 1024
/** How much of the end of the log is looked at for its pass. */
const END_LOOKED_AT_BYTES = 512
/** The line the last check of every gate leaves when it is done (`yarn dk run ... 'vitest <gate>'`). */
const LAST_CHECK_DONE = /^vitest \S+ \[DONE\] /
/** The folder of a work or a task: its date and its handle. */
const FOLDER_PATTERN = /^\d{4}-\d{2}-\d{2}-([wt]-[1-9]\d*(?:-[a-z0-9]+)*)$/
const ROLE_PATTERN = /^gate-(.*)\.log$/
const ESCAPE = '\u001B'
const BELL = '\u0007'
/** An escape code is no longer than this: an unfinished one this long is text. */
const ESCAPE_MAX_LENGTH = 64
const NOT_A_POINT = 'point is not one this server gave'
const UTF8_LONGEST = 4
const UTF8_CONTINUATION = 0b1000_0000
const UTF8_CONTINUATION_MASK = 0b1100_0000
const UTF8_LEADS = [
  { from: 0b1111_0000, length: 4 },
  { from: 0b1110_0000, length: 3 },
  { from: 0b1100_0000, length: 2 },
]

/** What the page gave back: the log it was reading, and how far it got. */
type AskedPoint = ReadPoint & { readonly log: string }

const START: ReadPoint = { offset: 0, tail: Buffer.alloc(0) }

function pointText(log: string, point: ReadPoint): string {
  const asked = { log, offset: point.offset, tail: point.tail.toString('base64') }
  return Buffer.from(JSON.stringify(asked)).toString('base64url')
}

/** The point a text says, when it is one: a log, an offset, and the last bytes read, no more than `TAIL_LENGTH`. */
function askedPointOf(text: string): AskedPoint | undefined {
  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.from(text, 'base64url').toString('utf8'))
  } catch {
    return undefined
  }
  if (!isObject(parsed) || typeof parsed.log !== 'string' || typeof parsed.tail !== 'string') {
    return undefined
  }
  const [log, offset, tail] = [parsed.log, parsed.offset, Buffer.from(parsed.tail, 'base64')]
  const isPoint =
    typeof offset === 'number' && Number.isSafeInteger(offset) && tail.length <= Math.min(TAIL_LENGTH, offset)
  return isPoint ? { log, offset, tail } : undefined
}

/** The length of `bytes` up to the last whole UTF-8 character. */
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

/** Whether the end of a text, from its last escape, is a code that is not finished. */
function isEscapeUnfinished(end: string): boolean {
  const body = end.slice(ESCAPE.length)
  if (end.length > ESCAPE_MAX_LENGTH) {
    return false
  }
  if (body.startsWith('[')) {
    return /^[0-?]*[ -/]*$/.test(body.slice(1))
  }
  return body.startsWith(']') ? !body.includes(BELL) : body === ''
}

/** The part of `bytes` that ends in a whole character and a whole escape code. */
function wholeBytes(bytes: Buffer): Buffer {
  const characters = bytes.subarray(0, wholeCharactersLength(bytes))
  const escapeAt = characters.lastIndexOf(ESCAPE)
  const isCut = escapeAt !== -1 && isEscapeUnfinished(characters.subarray(escapeAt).toString('latin1'))
  return isCut ? characters.subarray(0, escapeAt) : characters
}

/** Whether the last line the log has is the one the last check of a gate leaves. */
function isPassed(file: string): boolean {
  const size = sizeOf(file) ?? 0
  const end = readBytes(file, Math.max(0, size - END_LOOKED_AT_BYTES), size)?.toString('utf8') ?? ''
  const lastLine = stripVTControlCharacters(end)
    .split('\n')
    .map((line) => {
      return line.trim()
    })
    .findLast(Boolean)
  return lastLine !== undefined && LAST_CHECK_DONE.test(lastLine)
}

/** Who ran the gate, as the path tells: the handle of the folder it is in, when named by one, and the role. */
function whoRanIt(shown: string): { handle?: string; role: string } {
  const [, ...below] = shown.split('/')
  const folder = below[0] === DONE_FOLDER_NAME ? below[1] : below[0]
  const handle = FOLDER_PATTERN.exec(folder ?? '')?.[1]
  const name = below.at(-1) ?? ''
  return { ...(handle ? { handle } : {}), role: ROLE_PATTERN.exec(name)?.[1] ?? name }
}

/** Whether the log found is the one the page was reading, its folder moved to `.done` or not. */
function isSameLog(mainCheckout: string, asked: AskedPoint, found: string): boolean {
  const root = path.join(mainCheckout, STATE_FOLDER)
  return (
    asked.log === shownPath(mainCheckout, found) || isSameLogMoved(root, path.join(mainCheckout, asked.log), found)
  )
}

/**
 * The newest gate log of `mainCheckout` from `point`, the text on from there as the log has it, or from its start
 * when it is another log than the page read or was written anew.
 *
 * @throws {Error} When `point` is none that this gave.
 */
export function gateLogAfter(mainCheckout: string, point: string | undefined): SiteGateLog {
  const file = newestGateLog(mainCheckout)
  if (file === undefined) {
    return { isFound: false }
  }
  const asked = point === undefined ? undefined : askedPointOf(point)
  if (point !== undefined && !asked) {
    throw new Error(NOT_A_POINT)
  }
  const shown = shownPath(mainCheckout, file)
  const continued =
    asked !== undefined && isSameLog(mainCheckout, asked, file) && !isWrittenAnew(file, asked) ? asked : undefined
  const from = continued ?? START
  const read = wholeBytes(bytesAdded(file, from.offset, CHUNK_MAX_BYTES) ?? Buffer.alloc(0))
  const next = { offset: from.offset + read.length, tail: Buffer.concat([from.tail, read]).subarray(-TAIL_LENGTH) }
  return {
    isFound: true,
    path: shown,
    ...whoRanIt(shown),
    modifiedAt: modifiedAt(file) ?? 0,
    isPassed: isPassed(file),
    text: stripVTControlCharacters(read.toString('utf8')),
    isAnew: continued === undefined,
    point: pointText(shown, next),
  }
}
