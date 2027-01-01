import type { NewEvent } from '../../src/events/writtenEvent'
import type { WrittenEvent } from '../../src/events/writtenEvent'
import { afterEach } from 'vitest'
import { appendEvents } from '../../src/database/eventsTable'
import { beforeEach } from 'vitest'
import fs from 'node:fs'
import { onTestFinished } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { vi } from 'vitest'

// Under the limit of a stop of the browser site, which would not say what is held
const REMOVAL_MS = 60_000
// Above the wait, so that it is the wait that names what is held
const REMOVAL_HOOK_MS = REMOVAL_MS + 30_000

/** A temporary directory for each test of the suite that calls it, removed after the test: `repo.path` is a main checkout with no git. */
export function useTempRepo(): { readonly path: string } {
  let current: string | undefined
  beforeEach(() => {
    current = fs.mkdtempSync(path.join(os.tmpdir(), 'work-'))
    removeAfterTest(current)
  })
  afterEach(() => {
    current = undefined
  })
  return {
    get path() {
      // A path of '' would make the database in the real .work/ of the working directory
      if (!current) {
        throw new Error('useTempRepo: the path is there inside a test only')
      }
      return current
    },
  }
}

/** Removes a directory when the test is over: after what the test registers later, which may hold a file there. */
export function removeAfterTest(directory: string): void {
  onTestFinished(() => {
    return removeDirectory(directory)
  }, REMOVAL_HOOK_MS)
}

/**
 * Removes a directory, trying again for up to `REMOVAL_MS` while something of it is held; what is still held then is
 * named by node's error. Not by `maxRetries` of node: `rmSync` gives up at once on a busy file of Windows, and `rm`
 * does the retries of a file again for each retry of each directory above it, minutes for one busy file.
 */
export async function removeDirectory(directory: string): Promise<void> {
  await vi.waitFor(
    () => {
      return fs.promises.rm(directory, { recursive: true, force: true })
    },
    { timeout: REMOVAL_MS, interval: 200 }
  )
}

/** Writes events into the database of `mainCheckout` at the ISO time `at`, as the commands do. */
export function writeEvents(mainCheckout: string, at: string, ...events: NewEvent[]): WrittenEvent[] {
  return appendEvents(mainCheckout, events, { now: Date.parse(at) })
}

/** Writes a file of `mainCheckout`, its directories made. */
export function writeFileIn(mainCheckout: string, file: string, text: string): void {
  fs.mkdirSync(path.dirname(path.join(mainCheckout, file)), { recursive: true })
  fs.writeFileSync(path.join(mainCheckout, file), text)
}
