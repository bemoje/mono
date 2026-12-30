import fs from 'node:fs'
import path from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { DONE_DIRECTORY } from '../stateDirectory'
import { filesUnder } from '../filesUnder'
import { isFileSystemError } from '../fileSystemError'
import { STATE_DIRECTORY } from '../stateDirectory'
import { toError } from '@bemoje/fn/toError'
import { unlessGone } from '../unlessGone'

const GATE_LOG_PATTERN = /^gate-.*\.log$/
const POLL_MILLISECONDS = 250
/** The directory, beside those of the open works and tasks, that a closed one's directory moves to, with its logs. */
export const DONE_DIRECTORY_NAME = path.posix.basename(DONE_DIRECTORY)
/**
 * How many of the last bytes printed are read again at each look: other bytes there mean that the log was written
 * anew, also when the new run has grown past the old one's size since the last look.
 */
export const TAIL_LENGTH = 256
const NO_GATE_LOG_WORDS = `No gate log under ${STATE_DIRECTORY}/ yet: waiting for the first.`

/** Where a read of a log stopped: how far it got, and the last bytes it got, to know the log again. */
export type ReadPoint = {
  offset: number
  /** The last bytes read, no more than are compared at the next look. */
  tail: Buffer
}

type Followed = ReadPoint & {
  path: string
  // When last looked at
  modified: number
  decoder: StringDecoder
}

/** What prints a followed log on from where it got to. */
export type GateLogFollower = {
  /** What is new since the last call. */
  tick(): string
}

/**
 * The newest `gate-*.log` at any depth in the state directory of `mainCheckout` by modified time, the greater path on a
 * tie.
 */
export function newestGateLog(mainCheckout: string): string | undefined {
  // Git's own directory is skipped: the directory of the logs is a repo
  const logs = filesUnder(path.join(mainCheckout, STATE_DIRECTORY), '.git')
    .filter((file) => {
      return GATE_LOG_PATTERN.test(path.basename(file))
    })
    .flatMap((file) => {
      const modified = modifiedAt(file)
      return modified === undefined ? [] : [{ file, modified }]
    })
    .sort((a, b) => {
      return b.modified - a.modified || b.file.localeCompare(a.file)
    })
  return logs[0]?.file
}

// Each look reads the disk and returns the text to print next: a newer log from
// its start, under a heading; the followed one again from its start when it was
// written anew; else what was added to it. A log whose directory moved among
// the closed ones is the same log.
function gateLogFollower(mainCheckout: string): GateLogFollower {
  const root = path.join(mainCheckout, STATE_DIRECTORY)
  let followed: Followed | undefined
  let isWaitingSaid = false
  let isAtLineStart = true

  // Gives the heading that says so
  function startFollowing(file: string, note: string): string {
    followed = { path: file, modified: modifiedAt(file) ?? 0, offset: 0, tail: Buffer.alloc(0), decoder: utf8() }
    return `${isAtLineStart ? '' : '\n'}--- ${shownPath(mainCheckout, file)}${note}\n`
  }

  // Empty when the followed log goes on; none to print nothing yet
  function headingOf(newest: string): string | undefined {
    if (!followed) {
      return startFollowing(newest, '')
    }
    if (newest !== followed.path) {
      if (isSameLogMoved(root, followed.path, newest)) {
        followed.path = newest
      } else if ((modifiedAt(newest) ?? 0) >= followed.modified) {
        return startFollowing(newest, '')
      } else {
        // The followed log is gone from where it was, and the newest is older:
        // its directory is moving, or was removed
        return undefined
      }
    }
    return isWrittenAnew(followed.path, followed) ? startFollowing(newest, ' started again') : ''
  }

  function textOfLook(): string {
    const newest = newestGateLog(mainCheckout)
    if (newest === undefined) {
      const words = isWaitingSaid ? '' : `${NO_GATE_LOG_WORDS}\n`
      isWaitingSaid = true
      return words
    }
    const heading = headingOf(newest)
    if (heading === undefined || !followed) {
      return ''
    }
    const text = textAdded(followed)
    if (text !== '') {
      isAtLineStart = text.endsWith('\n')
    } else if (heading !== '') {
      isAtLineStart = true
    }
    return heading + text
  }

  return {
    // A look that throws changes nothing: the next prints what it would have
    tick() {
      const before = followed && { ...followed }
      try {
        return textOfLook()
      } catch (error) {
        followed = before
        throw toError(error)
      }
    },
  }
}

/**
 * Prints the newest gate log of `mainCheckout` and follows it by `write` until the process is ended. A file that cannot
 * be read, as one another program holds, is said as an error and tried again. Node only, so it runs anywhere.
 */
export function followGateLogs(mainCheckout: string, write: (text: string) => void): void {
  const follower = gateLogFollower(mainCheckout)
  let saidError = ''
  setInterval(() => {
    try {
      const text = follower.tick()
      saidError = ''
      if (text !== '') {
        write(text)
      }
    } catch (error) {
      if (!isFileSystemError(error)) {
        throw toError(error)
      }
      // Once, not at every look for as long as it lasts
      if (error.message !== saidError) {
        console.error(`error: ${error.message}`)
        saidError = error.message
      }
    }
  }, POLL_MILLISECONDS)
}

// Moves the followed state past what it gives
function textAdded(log: Followed): string {
  const bytes = bytesAdded(log.path, log.offset)
  log.modified = modifiedAt(log.path) ?? log.modified
  if (!bytes || bytes.length === 0) {
    return ''
  }
  log.offset += bytes.length
  log.tail = Buffer.concat([log.tail, bytes]).subarray(-TAIL_LENGTH)
  return log.decoder.write(bytes)
}

/**
 * The bytes added to `file` after `offset`, at most `limit` of them; none when it is not longer or is not there.
 */
export function bytesAdded(file: string, offset: number, limit = Infinity): Buffer | undefined {
  const size = sizeOf(file)
  return size === undefined || size <= offset ? undefined : readBytes(file, offset, Math.min(size, offset + limit))
}

/** Whether `file` was written anew since `point`: it is shorter, or the last bytes read are not there. */
export function isWrittenAnew(file: string, point: ReadPoint): boolean {
  const size = sizeOf(file)
  if (size === undefined) {
    return false
  }
  if (size < point.offset) {
    return true
  }
  const there = readBytes(file, point.offset - point.tail.length, point.offset)
  return there !== undefined && !there.equals(point.tail)
}

/** Whether `to` is the log `from`, its directory moved among those of the closed works and tasks. */
export function isSameLogMoved(root: string, from: string, to: string): boolean {
  const inDone = path.join(root, DONE_DIRECTORY_NAME)
  return path.relative(inDone, to) === path.relative(root, from)
}

function utf8(): StringDecoder {
  return new StringDecoder('utf8')
}

/** `file` as the logs are named to the reader: from `mainCheckout`, with forward slashes. */
export function shownPath(mainCheckout: string, file: string): string {
  return path.relative(mainCheckout, file).replaceAll('\\', '/')
}

/** When `file` was last written, in milliseconds; none when it is not there. */
export function modifiedAt(file: string): number | undefined {
  // Not there: moved with its closed directory since the walk
  return statOf(file)?.mtimeMs
}

/** The size of `file` in bytes; none when it is not there. */
export function sizeOf(file: string): number | undefined {
  return statOf(file)?.size
}

function statOf(file: string): fs.Stats | undefined {
  return unlessGone(() => {
    return fs.statSync(file)
  })
}

/** The bytes of `file` from `from` up to `to`, fewer when it is shorter; none when it is not there. */
export function readBytes(file: string, from: number, to: number): Buffer | undefined {
  const descriptor = unlessGone(() => {
    return fs.openSync(file, 'r')
  })
  if (descriptor === undefined) {
    return undefined
  }
  try {
    const bytes = Buffer.alloc(to - from)
    const count = fs.readSync(descriptor, bytes, 0, bytes.length, from)
    return bytes.subarray(0, count)
  } finally {
    fs.closeSync(descriptor)
  }
}
