import type { NewEvent } from '../../src/events/writtenEvent'
import type { WrittenEvent } from '../../src/events/writtenEvent'
import { afterEach } from 'vitest'
import { appendEvents } from '../../src/database/eventsTable'
import { beforeEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { vi } from 'vitest'

/** A temporary directory for each test of the suite that calls it, removed after the test: `repo.path` is a main checkout with no git. */
export function useTempRepo(): { readonly path: string } {
  let current: string | undefined
  beforeEach(() => {
    current = fs.mkdtempSync(path.join(os.tmpdir(), 'work-'))
  })
  afterEach(() => {
    // there is one: beforeEach made it
    removeDirectory(current!)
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

// With what it holds, also what a process that just ended has not let go yet
const REMOVAL = { recursive: true, force: true, maxRetries: 10 } as const
// Under the limit of a stop of the browser site, which would not say what is held
const REMOVAL_MS = 60_000

/** Removes a directory, waiting for what a process that just ended still holds of it. */
export function removeDirectory(directory: string): void {
  fs.rmSync(directory, REMOVAL)
}

/**
 * As `removeDirectory`, with timers running meanwhile. What is still held at the end is named by the error. Not by the
 * retries of node: those of a file are done again for each retry of each directory above it, minutes for one busy file.
 */
export async function removeDirectoryMeanwhile(directory: string): Promise<void> {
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
