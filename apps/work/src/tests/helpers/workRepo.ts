import type { Law } from '../../laws/Law'
import type { LawBook } from '../../laws/Law'
import type { NewWorkEvent } from '../../events/workEvents'
import type { RunGit } from '../../git/runGit'
import type { WorkEvent } from '../../events/workEvents'
import { afterEach } from 'vitest'
import { appendEvents } from '../../events/eventStore'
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
export function lead(type: string, body: object = {}): NewWorkEvent {
  return { type, by: 'lead', ...body } as NewWorkEvent
}

/** An event as written, with no database. */
export function plain(id: string, at: string, body: object): WorkEvent {
  return { id, at, by: 'lead', ...body } as WorkEvent
}

/** Writes events into the database of `main` at the ISO time `at`, as the commands do. */
export function writeEvents(main: string, at: string, ...events: NewWorkEvent[]): WorkEvent[] {
  return appendEvents(main, events, { now: Date.parse(at) })
}

/** Writes a file of `main`, its folders made. */
export function writeFile(main: string, file: string, text: string): void {
  fs.mkdirSync(path.dirname(path.join(main, file)), { recursive: true })
  fs.writeFileSync(path.join(main, file), text)
}

/** The `key` of each of `list`. */
export function pick(list: readonly object[], key: string): unknown[] {
  return list.map((one) => {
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

const law = (number: number, text: string, when: string, severity: Law['severity'], more = {}): Law => {
  return {
    number,
    law: text,
    when: [{ when, reason: 'Why.', check: 'Look.' }],
    unless: [],
    severity,
    consequence: 'It breaks.',
    enforced: { by: 'reader' },
    made: '2026-12-12',
    ...more,
  }
}

/** A law book of two laws and two situations. */
export const LAW_BOOK: LawBook = {
  whens: {
    USING_A_LAW: { what: 'A law is the reason for doing something.', seenBy: 'the reader' },
    PUSHING: { what: 'Running `git push`.', seenBy: 'the reader' },
  },
  laws: [
    law(1, 'Say the law you act on.', 'USING_A_LAW', 'COSTLY'),
    law(2, 'Never force a push.', 'PUSHING', 'IRREVERSIBLE', { unless: [{ when: 'USING_A_LAW' }] }),
  ],
}

const RECORD = '\u001e'
const FIELD = '\u001f'

export type LoggedCommit = { subject: string; body?: string; files?: string[]; parents?: number }

/** A git that says what a test gives it: `log` the commits as `git log` with TASK_LOG_ARGS prints them, `remote` an origin. */
export function gitSaying(commits: readonly LoggedCommit[] = []): RunGit {
  return (args) => {
    if (!args.includes('log')) {
      return args[0] === 'remote' ? 'https://github.com/o/r.git\n' : ''
    }
    return commits
      .map((one, i) => {
        const parents = new Array(one.parents ?? 1).fill('p'.repeat(40)).join(' ')
        const head = [String(i + 1).repeat(40), parents, '2026-12-12T11:00:00+01:00', one.subject]
        return `${RECORD}${head.join(FIELD)}${FIELD}${one.body ?? ''}\n${FIELD}\n\n${(one.files ?? []).join('\n')}\n`
      })
      .join('')
  }
}

/** A scenario for the site: an open piece with a plan, questions, a proposal, a put-off, two agents, an order. */
export function writeScenario(main: string): void {
  const event = (type: string, body: object) => {
    return { type, by: 'lead', work: 'w-1-site', ...body } as NewWorkEvent
  }
  writeEvents(main, '2026-12-13T08:00:00', event('work-opened', { title: 'site' }))
  writeFile(main, '.work/2026-12-13-w-1-site/1-plan.md', '### Task 1: First\n### Task 2: Second\n')
  const options = ['yes', 'no']
  writeEvents(
    main,
    '2026-12-13T08:10:00',
    event('awaiting-owner', { question: 'Build it?', options, holdsUp: 'task 2' }),
    event('awaiting-owner', { work: undefined, question: 'Click it', options, kind: 'action' }),
    event('law-proposal', { work: undefined, change: 'new', text: 'No sleeping', reason: 'r' }),
    event('deferred', { work: undefined, what: 'later', until: '2026-12-30' }),
    event('agent-joined', { by: 'hook', agent: 'a1', role: 'builder' }),
    event('agent-joined', { by: 'hook', agent: 'a2', role: 'reviewer' }),
    event('agent-reported', { by: 'hook', agent: 'a2', did: 'looked' }),
    event('order-set', { list: ['w-1-site task 1: first', 'free work'] })
  )
}
