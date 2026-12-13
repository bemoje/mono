import type { NewWorkEvent } from '../../events/workEvent'
import type { WorkEvent } from '../../events/workEvent'
import { afterEach } from 'vitest'
import { appendEvents } from '../../database/eventsTable'
import { beforeEach } from 'vitest'
import fs from 'node:fs'
import { newEvent } from './fixtures'
import os from 'node:os'
import path from 'node:path'

/** A temporary folder for each test of the suite that calls it, removed after the test: `repo.path` is a main checkout with no git. */
export function useTempRepo(): { readonly path: string } {
  let current: string | undefined
  beforeEach(() => {
    current = fs.mkdtempSync(path.join(os.tmpdir(), 'work-'))
  })
  afterEach(() => {
    // there is one: beforeEach made it
    fs.rmSync(current!, { recursive: true, force: true })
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
export function writeEvents(mainCheckout: string, at: string, ...events: NewWorkEvent[]): WorkEvent[] {
  return appendEvents(mainCheckout, events, { now: Date.parse(at) })
}

/** Writes a file of `mainCheckout`, its folders made. */
export function writeFileIn(mainCheckout: string, file: string, text: string): void {
  fs.mkdirSync(path.dirname(path.join(mainCheckout, file)), { recursive: true })
  fs.writeFileSync(path.join(mainCheckout, file), text)
}

/** A scenario for the site: an open piece with a plan, questions, a proposal, a put-off, two agents, an order. */
export function writeScenario(mainCheckout: string): void {
  const work = 'w-1-site'
  writeEvents(mainCheckout, '2026-12-13T12:00:00Z', newEvent('work-opened', { work, title: 'site' }))
  writeFileIn(mainCheckout, '.work/2026-12-13-w-1-site/1-plan.md', '### Task 1: First\n### Task 2: Second\n')
  const options = ['yes', 'no']
  writeEvents(
    mainCheckout,
    '2026-12-13T12:10:00Z',
    newEvent('awaiting-owner', { work, question: 'Build it?', options, holdsUp: 'task 2' }),
    newEvent('awaiting-owner', { question: 'Click it', options, kind: 'action' }),
    newEvent('law-proposal', { change: 'new', text: 'No sleeping', reason: 'r' }),
    newEvent('deferred', { what: 'later', until: '2026-12-30' }),
    newEvent('agent-joined', { work, by: 'hook', agent: 'a1', role: 'builder' }),
    newEvent('agent-joined', { work, by: 'hook', agent: 'a2', role: 'reviewer' }),
    newEvent('agent-reported', { work, by: 'hook', agent: 'a2', did: 'looked' }),
    newEvent('order-set', { work, list: ['w-1-site task 1: first', 'free work'] })
  )
}
