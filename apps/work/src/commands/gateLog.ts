/** `yarn work gate-log`: the newest gate log under `.work/`, followed as it grows. Node only, so it runs anywhere. */
import fs from 'node:fs'
import path from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { STATE_FOLDER } from '../stateFolder'

const GATE_LOG_PATTERN = /^gate-.*\.log$/
const POLL_MILLISECONDS = 250
/** The folder under `.work/` a closed work's or task's folder moves to, with its logs. */
const DONE_FOLDER_NAME = '.done'
/**
 * How many of the last bytes printed are read again at each look: other bytes there mean that the log was written
 * anew, also when the new run has grown past the old one's size since the last look.
 */
const TAIL_LENGTH = 256
/** What it says once while there is no gate log. */
export const NO_GATE_LOG_WORDS = `No gate log under ${STATE_FOLDER}/ yet: waiting for the first.`

type Followed = {
  path: string
  /** Its modified time when last looked at. */
  modified: number
  offset: number
  /** The last bytes printed, up to `TAIL_LENGTH`. */
  tail: Buffer
  decoder: StringDecoder
}

/** What reads a followed log from the point it has printed to: `tick` gives what is new since the last call. */
export type GateLogFollower = {
  tick(): string
}

/** The newest `gate-*.log` at any depth under `.work/` of `mainCheckout` by modified time, the greater path on a tie. */
export function newestGateLog(mainCheckout: string): string | undefined {
  const root = path.join(mainCheckout, STATE_FOLDER)
  if (!fs.existsSync(root)) {
    return undefined
  }
  const logs = fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => {
      return entry.isFile() && GATE_LOG_PATTERN.test(entry.name)
    })
    .flatMap((entry) => {
      const file = path.join(entry.parentPath, entry.name)
      const modified = modifiedAt(file)
      return modified === undefined ? [] : [{ file, modified }]
    })
    .sort((a, b) => {
      return b.modified - a.modified || b.file.localeCompare(a.file)
    })
  return logs[0]?.file
}

/**
 * A follower of the gate logs of `mainCheckout`. Each `tick` reads the disk and returns the text to print next: a
 * newer log from its start, under a heading; the followed one again from its start when it was written anew; else
 * what was added to it. A log whose folder moved to `.work/.done/` is the same log.
 */
export function gateLogFollower(mainCheckout: string): GateLogFollower {
  const root = path.join(mainCheckout, STATE_FOLDER)
  let followed: Followed | undefined
  let isWaitingSaid = false
  let isAtLineStart = true

  /** Follows `file` from its start; gives the heading that says so. */
  function startFollowing(file: string, note: string): string {
    followed = { path: file, modified: modifiedAt(file) ?? 0, offset: 0, tail: Buffer.alloc(0), decoder: utf8() }
    return `${isAtLineStart ? '' : '\n'}--- ${shownPath(mainCheckout, file)}${note}\n`
  }

  /** The heading to print before the text of the log followed now, empty when it goes on; none to print nothing yet. */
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
        // The followed log is gone from where it was, and the newest is older: its folder is moving, or was removed
        return undefined
      }
    }
    return isWrittenAnew(followed) ? startFollowing(newest, ' started again') : ''
  }

  return {
    tick() {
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
    },
  }
}

/** Prints the newest gate log of `mainCheckout` and follows it by `write` until the process is ended. */
export function followGateLogs(mainCheckout: string, write: (text: string) => void): void {
  const follower = gateLogFollower(mainCheckout)
  setInterval(() => {
    const text = follower.tick()
    if (text !== '') {
      write(text)
    }
  }, POLL_MILLISECONDS)
}

/** What was added to the log since the last look, decoded; the followed state moved past it. */
function textAdded(log: Followed): string {
  const size = sizeOf(log.path)
  const bytes = size === undefined || size <= log.offset ? undefined : readBytes(log.path, log.offset, size)
  log.modified = modifiedAt(log.path) ?? log.modified
  if (!bytes || bytes.length === 0) {
    return ''
  }
  log.offset += bytes.length
  log.tail = Buffer.concat([log.tail, bytes]).subarray(-TAIL_LENGTH)
  return log.decoder.write(bytes)
}

/** Whether the log was written anew since the last look: it is shorter, or the last bytes printed are not there. */
function isWrittenAnew(log: Followed): boolean {
  const size = sizeOf(log.path)
  if (size === undefined) {
    return false
  }
  if (size < log.offset) {
    return true
  }
  const there = readBytes(log.path, log.offset - log.tail.length, log.offset)
  return there !== undefined && !there.equals(log.tail)
}

/** Whether `to` is the log `from`, its folder moved under `.work/.done/`. */
function isSameLogMoved(root: string, from: string, to: string): boolean {
  const inDone = path.join(root, DONE_FOLDER_NAME)
  return path.relative(inDone, to) === path.relative(root, from)
}

function utf8(): StringDecoder {
  return new StringDecoder('utf8')
}

function shownPath(mainCheckout: string, file: string): string {
  return path.relative(mainCheckout, file).replaceAll('\\', '/')
}

function modifiedAt(file: string): number | undefined {
  try {
    return fs.statSync(file).mtimeMs
  } catch {
    // The log was moved to .done/ between the walk and the stat
    return undefined
  }
}

function sizeOf(file: string): number | undefined {
  try {
    return fs.statSync(file).size
  } catch {
    return undefined
  }
}

/** The bytes of `file` from `from` up to `to`, fewer when it is shorter; none when it cannot be read. */
function readBytes(file: string, from: number, to: number): Buffer | undefined {
  const bytes = Buffer.alloc(to - from)
  let descriptor: number | undefined
  try {
    descriptor = fs.openSync(file, 'r')
    const count = fs.readSync(descriptor, bytes, 0, bytes.length, from)
    return bytes.subarray(0, count)
  } catch {
    return undefined
  } finally {
    if (descriptor !== undefined) {
      fs.closeSync(descriptor)
    }
  }
}
