import type { NewEvent } from '../../src/events/writtenEvent'
import type { WrittenEvent } from '../../src/events/writtenEvent'
import { afterEach } from 'vitest'
import { appendEvents } from '../../src/database/eventsTable'
import { beforeEach } from 'vitest'
import fs from 'node:fs'
import { onTestFinished } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

/** A temporary directory for each test of the suite that calls it, removed after the test: `repo.path` is a main checkout with no git. */
export function useTempRepo(): { readonly path: string } {
  let current: string | undefined
  beforeEach(() => {
    const made = fs.mkdtempSync(path.join(os.tmpdir(), 'work-'))
    current = made
    // Not in afterEach: what the test registers later may hold a file there, and is closed first
    onTestFinished(() => {
      return removeWhenFree(made)
    })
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

/** Writes events into the database of `mainCheckout` at the ISO time `at`, as the commands do. */
export function writeEvents(mainCheckout: string, at: string, ...events: NewEvent[]): WrittenEvent[] {
  return appendEvents(mainCheckout, events, { now: Date.parse(at) })
}

/** Writes a file of `mainCheckout`, its directories made. */
export function writeFileIn(mainCheckout: string, file: string, text: string): void {
  fs.mkdirSync(path.dirname(path.join(mainCheckout, file)), { recursive: true })
  fs.writeFileSync(path.join(mainCheckout, file), text)
}
