/** `yarn work gate-log`: the newest gate log under `.work/`, followed as it grows. Node only, so it runs anywhere. */
import fs from 'node:fs'
import path from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { STATE_FOLDER } from '../stateFolder'

const GATE_LOG_PATTERN = /^gate-.*\.log$/
const POLL_MILLISECONDS = 250
/** What it says once while there is no gate log. */
export const NO_GATE_LOG_WORDS = `No gate log under ${STATE_FOLDER}/ yet: waiting for the first.`

type Followed = {
  readonly path: string
  offset: number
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

/** A follower of the gate logs of `mainCheckout`. Each `tick` reads the disk and returns the text to print next. */
export function gateLogFollower(mainCheckout: string): GateLogFollower {
  let followed: Followed | undefined
  let isWaitingSaid = false
  let isAtLineStart = true

  function headingBeforeText(heading: string): string {
    return `${isAtLineStart ? '' : '\n'}${heading}\n`
  }

  function textFrom(log: Followed): string {
    const size = sizeOf(log.path)
    if (size === undefined || size <= log.offset) {
      return ''
    }
    const bytes = readBytes(log.path, log.offset, size)
    log.offset += bytes.length
    return log.decoder.write(bytes)
  }

  return {
    tick() {
      const newest = newestGateLog(mainCheckout)
      if (newest === undefined) {
        const words = isWaitingSaid ? '' : `${NO_GATE_LOG_WORDS}\n`
        isWaitingSaid = true
        return words
      }
      let heading = ''
      if (followed?.path !== newest) {
        followed = { path: newest, offset: 0, decoder: new StringDecoder('utf8') }
        heading = headingBeforeText(`--- ${shownPath(mainCheckout, newest)}`)
      } else if ((sizeOf(newest) ?? 0) < followed.offset) {
        followed = { path: newest, offset: 0, decoder: new StringDecoder('utf8') }
        heading = headingBeforeText(`--- ${shownPath(mainCheckout, newest)} started again`)
      }
      const text = textFrom(followed)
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

function readBytes(file: string, from: number, to: number): Buffer {
  const bytes = Buffer.alloc(to - from)
  let descriptor: number | undefined
  try {
    descriptor = fs.openSync(file, 'r')
    const count = fs.readSync(descriptor, bytes, 0, bytes.length, from)
    return bytes.subarray(0, count)
  } catch {
    return Buffer.alloc(0)
  } finally {
    if (descriptor !== undefined) {
      fs.closeSync(descriptor)
    }
  }
}
