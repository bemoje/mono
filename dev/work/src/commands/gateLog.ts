/** `yarn work gate-log`: the newest gate log under `.work/`, followed as it grows. Node only, so it runs anywhere. */
import fs from 'node:fs'
import path from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { STATE_FOLDER } from '../stateFolder'

const GATE_LOG_PATTERN = /^gate-.*\.log$/
const POLL_MILLISECONDS = 250
/** The folder under `.work/` a closed work's or task's folder moves to, with its logs. */
export const DONE_FOLDER_NAME = '.done'
/**
 * How many of the last bytes printed are read again at each look: other bytes there mean that the log was written
 * anew, also when the new run has grown past the old one's size since the last look.
 */
export const TAIL_LENGTH = 256
/** What it says once while there is no gate log. */
const NO_GATE_LOG_WORDS = `No gate log under ${STATE_FOLDER}/ yet: waiting for the first.`

/** Where a read of a log stopped: how far it got, and the last bytes it got, to know the log again. */
export type ReadPoint = {
  offset: number
  /** The last bytes read, up to `TAIL_LENGTH`. */
  tail: Buffer
}

type Followed = ReadPoint & {
  path: string
  /** Its modified time when last looked at. */
  modified: number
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
  const logs = gateLogsIn(root)
    .flatMap((file) => {
      const modified = modifiedAt(file)
      return modified === undefined ? [] : [{ file, modified }]
    })
    .sort((a, b) => {
      return b.modified - a.modified || b.file.localeCompare(a.file)
    })
  return logs[0]?.file
}

/** The gate logs at any depth in `folder`, not looked for in git's own folder: `.work/` is a repo. */
function gateLogsIn(folder: string): string[] {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name)
    if (entry.isDirectory()) {
      return entry.name === '.git' ? [] : gateLogsIn(file)
    }
    return entry.isFile() && GATE_LOG_PATTERN.test(entry.name) ? [file] : []
  })
}

/**
 * A follower of the gate logs of `mainCheckout`. Each `tick` reads the disk and returns the text to print next: a
 * newer log from its start, under a heading; the followed one again from its start when it was written anew; else
 * what was added to it. A log whose folder moved to `.work/.done/` is the same log.
 */
function gateLogFollower(mainCheckout: string): GateLogFollower {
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
    return isWrittenAnew(followed.path, followed) ? startFollowing(newest, ' started again') : ''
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
 * The bytes added to `file` after `offset`, at most `limit` of them; none when it is not longer or cannot be read.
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

/** Whether `to` is the log `from`, its folder moved under `.work/.done/`. */
export function isSameLogMoved(root: string, from: string, to: string): boolean {
  const inDone = path.join(root, DONE_FOLDER_NAME)
  return path.relative(inDone, to) === path.relative(root, from)
}

function utf8(): StringDecoder {
  return new StringDecoder('utf8')
}

/** `file` as the logs are named to the reader: from `mainCheckout`, with forward slashes. */
export function shownPath(mainCheckout: string, file: string): string {
  return path.relative(mainCheckout, file).replaceAll('\\', '/')
}

/** When `file` was last written, in milliseconds; none when it cannot be read. */
export function modifiedAt(file: string): number | undefined {
  try {
    return fs.statSync(file).mtimeMs
  } catch {
    // The log was moved to .done/ between the walk and the stat
    return undefined
  }
}

/** The size of `file` in bytes; none when it cannot be read. */
export function sizeOf(file: string): number | undefined {
  try {
    return fs.statSync(file).size
  } catch {
    return undefined
  }
}

/** The bytes of `file` from `from` up to `to`, fewer when it is shorter; none when it cannot be read. */
export function readBytes(file: string, from: number, to: number): Buffer | undefined {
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
