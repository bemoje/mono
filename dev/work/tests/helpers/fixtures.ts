import type { Law } from '../../src/laws/lawBook'
import type { LawBook } from '../../src/laws/lawBook'
import type { NewEvent } from '../../src/events/writtenEvent'
import type { Commit } from '../../src/works/commits'
import type { OpenHow } from '../../src/commands/openCommand'
import type { RunGit } from '../../src/git/runGit'
import type { WrittenEvent } from '../../src/events/writtenEvent'
import { LOG_FIELD_SEPARATOR } from '../../src/works/commits'
import { LOG_RECORD_SEPARATOR } from '../../src/works/commits'

/** When the events of a test were written, where the time does not matter. */
export const WRITTEN_AT = '2026-12-01T10:00:00Z'

/** An event to write: its type and fields, by the lead unless `by` says otherwise. */
export function newEvent(type: NewEvent['type'], body: object = {}): NewEvent {
  // The cast holds because the fields are checked when the event is written (checkedEvent)
  return { type, by: 'lead', ...body } as NewEvent
}

/** An event as written, with no database. */
export function storedEvent(id: string, at: string, body: object): WrittenEvent {
  // The cast holds because nothing checks a stored event here: a test may make one that a new event could not be
  return { id, at, by: 'lead', ...body } as WrittenEvent
}

/** A commit of a work, with its subtask when it names one. */
export function workCommit(sha: string, subtask?: Commit['subtask'], files: readonly string[] = []): Commit {
  return {
    sha,
    tree: `tree of ${sha}`,
    parents: [],
    subject: 's',
    at: WRITTEN_AT,
    ...(subtask === undefined ? {} : { subtask }),
    files: [...files],
    merge: false,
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
} as const satisfies LawBook

type LoggedCommit = { subject: string; body?: string; files?: string[]; parents?: number; parent?: string }

/** A git that says what a test gives it: `log` the commits as `git log` with COMMIT_LOG_ARGS prints them, `remote` an origin. */
export function gitSaying(commits: readonly LoggedCommit[] = []): RunGit {
  return (args) => {
    if (!args.includes('log')) {
      return args[0] === 'remote' ? 'https://github.com/o/r.git\n' : ''
    }
    const [record, field] = [LOG_RECORD_SEPARATOR, LOG_FIELD_SEPARATOR]
    return commits
      .map((one, i) => {
        const parents = new Array(one.parents ?? 1).fill(one.parent ?? 'p'.repeat(40)).join(' ')
        const head = [shaOf(i + 1), treeOf(i + 1), parents, '2026-12-12T11:00:00+01:00', one.subject]
        return `${record}${head.join(field)}${field}${one.body ?? ''}\n${field}\n\n${(one.files ?? []).join('\n')}\n`
      })
      .join('')
  }
}

/** A sha of 40 hex digits for each number up to 255, with its first 7 apart from every other's. */
function shaOf(number: number) {
  return number.toString(16).padStart(2, '0').repeat(20)
}

/** The sha of the tree of the commit `shaOf` gives. */
function treeOf(number: number) {
  return shaOf(number).replaceAll('0', 'e')
}

/** What a work is opened with where git makes any worktree, and every install passes. */
export const OPEN_HOW: Readonly<OpenHow> = {
  run: gitSaying(),
  runYarn: () => {
    return Promise.resolve({ exitCode: 0, output: '' })
  },
  removeLeftovers: () => {
    return Promise.resolve()
  },
  say: () => {},
}
