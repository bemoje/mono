import type { Law } from '../../laws/lawBook'
import type { LawBook } from '../../laws/lawBook'
import type { NewWorkEvent } from '../../events/workEvent'
import type { RunGit } from '../../git/runGit'
import type { WorkEvent } from '../../events/workEvent'
import { afterEach } from 'vitest'
import { appendEvents } from '../../database/eventsTable'
import { beforeEach } from 'vitest'
import fs from 'node:fs'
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

/** An event to write: its type and fields, by the lead unless `by` says otherwise. */
export function eventOf(type: NewWorkEvent['type'], body: object = {}): NewWorkEvent {
  // The cast holds because the fields are checked when the event is written (checkedEvent)
  return { type, by: 'lead', ...body } as NewWorkEvent
}

/** An event as written, with no database. */
export function storedEvent(id: string, at: string, body: object): WorkEvent {
  // The cast holds because nothing checks a stored event here: a test may make one that a new event could not be
  return { id, at, by: 'lead', ...body } as WorkEvent
}

/** Writes events into the database of `mainCheckout` at the ISO time `at`, as the commands do. */
export function writeEvents(mainCheckout: string, at: string, ...events: NewWorkEvent[]): WorkEvent[] {
  return appendEvents(mainCheckout, events, { now: Date.parse(at) })
}

/** Writes a file of `mainCheckout`, its folders made. */
export function writeFile(mainCheckout: string, file: string, text: string): void {
  fs.mkdirSync(path.dirname(path.join(mainCheckout, file)), { recursive: true })
  fs.writeFileSync(path.join(mainCheckout, file), text)
}

/** The `key` of each of `list`. */
export function valuesOf(list: readonly object[], key: string): unknown[] {
  return list.map((one) => {
    // The cast holds because any object can be read by a key: a key it has not gives undefined
    return (one as Record<string, unknown>)[key]
  })
}

/** The message of what `fn` throws with `args`; empty when it throws nothing. */
export function messageOf<Args extends unknown[]>(fn: (...args: Args) => unknown, ...args: Args): string {
  try {
    fn(...args)
    return ''
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

/** A law with the fields a test does not name made up. */
const lawOf = (fields: Partial<Law> & Pick<Law, 'number' | 'law' | 'severity'>): Law => {
  return {
    when: [{ when: 'USING_A_LAW', reason: 'Why.', check: 'Look.' }],
    unless: [],
    consequence: 'It breaks.',
    enforced: { by: 'reader' },
    made: '2026-12-12',
    ...fields,
  }
}

/** A law book of two laws and two situations. */
export const LAW_BOOK = {
  whens: {
    USING_A_LAW: { what: 'A law is the reason for doing something.', seenBy: 'the reader' },
    PUSHING: { what: 'Running `git push`.', seenBy: 'the reader' },
  },
  laws: [
    lawOf({ number: 1, law: 'Say the law you act on.', severity: 'COSTLY' }),
    lawOf({
      number: 2,
      law: 'Never force a push.',
      severity: 'IRREVERSIBLE',
      when: [{ when: 'PUSHING', reason: 'Why.', check: 'Look.' }],
      unless: [{ when: 'USING_A_LAW' }],
    }),
  ] as const,
} satisfies LawBook

const RECORD = '\u001e'
const FIELD = '\u001f'

export type LoggedCommit = { subject: string; body?: string; files?: string[]; parents?: number }

/** A sha of 40 hex digits for each number up to 255, with its first 7 apart from every other's. */
const shaOf = (number: number) => {
  return number.toString(16).padStart(2, '0').repeat(20)
}

/** A git that says what a test gives it: `log` the commits as `git log` with COMMIT_LOG_ARGS prints them, `remote` an origin. */
export function gitSaying(commits: readonly LoggedCommit[] = []): RunGit {
  return (args) => {
    if (!args.includes('log')) {
      return args[0] === 'remote' ? 'https://github.com/o/r.git\n' : ''
    }
    return commits
      .map((one, i) => {
        const parents = new Array(one.parents ?? 1).fill('p'.repeat(40)).join(' ')
        const head = [shaOf(i + 1), parents, '2026-12-12T11:00:00+01:00', one.subject]
        return `${RECORD}${head.join(FIELD)}${FIELD}${one.body ?? ''}\n${FIELD}\n\n${(one.files ?? []).join('\n')}\n`
      })
      .join('')
  }
}

/** A scenario for the site: an open piece with a plan, questions, a proposal, a put-off, two agents, an order. */
export function writeScenario(mainCheckout: string): void {
  const work = 'w-1-site'
  writeEvents(mainCheckout, '2026-12-13T08:00:00', eventOf('work-opened', { work, title: 'site' }))
  writeFile(mainCheckout, '.work/2026-12-13-w-1-site/1-plan.md', '### Task 1: First\n### Task 2: Second\n')
  const options = ['yes', 'no']
  writeEvents(
    mainCheckout,
    '2026-12-13T08:10:00',
    eventOf('awaiting-owner', { work, question: 'Build it?', options, holdsUp: 'task 2' }),
    eventOf('awaiting-owner', { question: 'Click it', options, kind: 'action' }),
    eventOf('law-proposal', { change: 'new', text: 'No sleeping', reason: 'r' }),
    eventOf('deferred', { what: 'later', until: '2026-12-30' }),
    eventOf('agent-joined', { work, by: 'hook', agent: 'a1', role: 'builder' }),
    eventOf('agent-joined', { work, by: 'hook', agent: 'a2', role: 'reviewer' }),
    eventOf('agent-reported', { work, by: 'hook', agent: 'a2', did: 'looked' }),
    eventOf('order-set', { work, list: ['w-1-site task 1: first', 'free work'] })
  )
}
