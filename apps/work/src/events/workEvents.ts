/**
 * What happens in the work, as typed events: what an event of each type holds, and what a list of
 * them says. ../database/eventsTable.ts keeps them.
 *
 * One table, `EVENT_FIELDS`, says each type's fields and which are required: `checkedEvent` reads it, and so do the
 * options of `yarn work event` (../commands/eventCommand.ts).
 */
import type { Law } from '../laws/Law'
import { isObject } from '@bemoje/is/isObject'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/** Who records an event: a hook, Claude in the main checkout, a sub agent in a worktree of its own, the owner on the site. */
const EVENT_WRITERS = ['hook', 'lead', 'agent', 'owner'] as const

interface WorkEventBase {
  /** `<milliseconds since 1970>-<8 hex digits>`: in order of time, never the same twice. */
  readonly id: string
  /** The time, as ISO text. */
  readonly at: string
  readonly by: (typeof EVENT_WRITERS)[number]
  /** The piece of work's handle. */
  readonly work?: string
  /** The agent's ID, as Claude Code gives it. */
  readonly agent?: string
  readonly session?: string
}

export type QuestionKind = 'decision' | 'action'
const WORK_OUTCOMES = ['done', 'given-up'] as const
export type WorkOutcome = (typeof WORK_OUTCOMES)[number]

/** What a question says, each part of which a `question-reworded` may say anew. */
interface QuestionWords {
  readonly question?: string
  readonly options?: readonly string[]
  readonly says?: readonly string[]
  readonly pick?: string
  readonly kind?: QuestionKind
  readonly why?: string
  readonly how?: string
  readonly holdsUp?: string
}
const QUESTION_WORDS = ['question', 'options', 'says', 'pick', 'kind', 'why', 'how', 'holdsUp'] as const

type WorkEventBody =
  | { readonly type: 'session-started'; readonly how: string }
  | {
      readonly type: 'work-opened'
      readonly title: string
      /** Its design and plan, as paths from the main checkout: only an old event has them, a new piece's are in its folder. */
      readonly design?: string
      readonly plan?: string
      /** Which of the plan's tasks are its own; all of them when none are said. */
      readonly tasks?: readonly number[]
    }
  | {
      readonly type: 'agent-dispatched'
      readonly what: string
      readonly role?: string
      /** The kind of agent, as Claude Code names it (`general-purpose`, `Explore`). */
      readonly kind?: string
      readonly model?: string
    }
  | { readonly type: 'agent-joined'; readonly role: string; readonly what?: string }
  | { readonly type: 'agent-reported'; readonly did: string; readonly needs?: string; readonly kind?: string }
  | { readonly type: 'work-closed'; readonly outcome: WorkOutcome }
  | {
      readonly type: 'awaiting-owner'
      readonly q?: number
      /** One line that reads cold, with no news of the moment in it: the news goes in `why`. */
      readonly question: string
      /** What each option means, one line each. */
      readonly options: readonly string[]
      /** What the owner types for each option, a word or two, in the order of `options`. */
      readonly says?: readonly string[]
      readonly pick?: string
      /** A choice (`decision`), or something only the owner can do or confirm (`action`). */
      readonly kind?: QuestionKind
      readonly why?: string
      /** An action's steps: the command, the page. */
      readonly how?: string
      /** What is held up or wrong while it is open. */
      readonly holdsUp?: string
    }
  | ({
      /** A question said anew, in part or in whole: what it names replaces the question's own, the newest last. */
      readonly type: 'question-reworded'
      /** The question, by its number: `Q15`. */
      readonly of: string
    } & QuestionWords)
  | { readonly type: 'deferred'; readonly what: string; readonly until: string }
  | {
      readonly type: 'law-proposal'
      readonly q?: number
      readonly change: 'new' | 'change' | 'repeal'
      readonly law?: number
      readonly text: string
      readonly reason: string
    }
  | { readonly type: 'law-doubted'; readonly law: number; readonly missing: string }
  | { readonly type: 'law-broken'; readonly law: number; readonly what: string; readonly done: string }
  | { readonly type: 'blocked'; readonly on: string }
  | { readonly type: 'found'; readonly where: string; readonly what: string }
  | {
      readonly type: 'settled'
      /** The id of the event that is over. */
      readonly event: string
      readonly how: 'answered' | 'done' | 'dropped' | 'made-a-law' | 'refused'
      readonly answer?: string
    }
  | { readonly type: 'decision'; readonly what: string; readonly who: 'owner' | 'lead'; readonly why: string }
  | { readonly type: 'order-set'; readonly list: readonly string[] }
  | { readonly type: 'note'; readonly text: string }
  /** A task of the piece's plan finished with no commit that names it. */
  | { readonly type: 'task-done'; readonly work: string; readonly task: number; readonly why: string }
  /** A commit of the piece with no `Task:` line: it carries `task`, or no task when none is given. */
  | { readonly type: 'commit-placed'; readonly work: string; readonly commit: string; readonly task?: number }

export type WorkEvent = WorkEventBase & WorkEventBody
/** An event before it is written: no id, no time, no question number. */
export type NewWorkEvent = Omit<WorkEventBase, 'id' | 'at'> & WorkEventBody
export type WorkEventType = WorkEvent['type']

/** What a field holds: text, a whole number, a list of texts or of whole numbers. */
export type FieldKind = 'text' | 'number' | 'texts' | 'numbers'

export interface EventField {
  readonly kind: FieldKind
  readonly required?: true
  /** The only values it may take. */
  readonly values?: readonly string[]
}

const text = { kind: 'text' } as const
const needed = { kind: 'text', required: true } as const
const number = { kind: 'number' } as const

/** The fields every event may have; `by` it must. */
const BASE_FIELDS: Readonly<Record<string, EventField>> = {
  by: { kind: 'text', required: true, values: EVENT_WRITERS },
  work: text,
  agent: text,
  session: text,
}

/** Each type's own fields, and which are required: the one table. */
export const EVENT_FIELDS: Readonly<Record<WorkEventType, Readonly<Record<string, EventField>>>> = {
  'session-started': { how: needed },
  'work-opened': { title: needed, tasks: { kind: 'numbers' } },
  'agent-dispatched': { what: needed, role: text, kind: text, model: text },
  'agent-joined': { role: needed, what: text },
  'agent-reported': { did: needed, needs: text, kind: text },
  'work-closed': { outcome: { kind: 'text', required: true, values: WORK_OUTCOMES } },
  'awaiting-owner': {
    q: number,
    question: needed,
    options: { kind: 'texts', required: true },
    says: { kind: 'texts' },
    pick: text,
    kind: { kind: 'text', values: ['decision', 'action'] },
    why: text,
    how: text,
    holdsUp: text,
  },
  'question-reworded': {
    of: needed,
    question: text,
    options: { kind: 'texts' },
    says: { kind: 'texts' },
    pick: text,
    kind: { kind: 'text', values: ['decision', 'action'] },
    why: text,
    how: text,
    holdsUp: text,
  },
  'deferred': { what: needed, until: needed },
  'law-proposal': {
    q: number,
    change: { kind: 'text', required: true, values: ['new', 'change', 'repeal'] },
    law: number,
    text: needed,
    reason: needed,
  },
  'law-doubted': { law: { kind: 'number', required: true }, missing: needed },
  'law-broken': { law: { kind: 'number', required: true }, what: needed, done: needed },
  'blocked': { on: needed },
  'found': { where: needed, what: needed },
  'settled': {
    event: needed,
    how: { kind: 'text', required: true, values: ['answered', 'done', 'dropped', 'made-a-law', 'refused'] },
    answer: text,
  },
  'decision': { what: needed, who: { kind: 'text', required: true, values: ['owner', 'lead'] }, why: needed },
  'order-set': { list: { kind: 'texts', required: true } },
  'note': { text: needed },
  'task-done': { work: needed, task: { kind: 'number', required: true }, why: needed },
  'commit-placed': { work: needed, commit: needed, task: number },
}

/** The types that stay open until a `settled` event names them. */
const TO_SETTLE: ReadonlySet<WorkEventType> = new Set([
  'awaiting-owner',
  'deferred',
  'law-proposal',
  'law-doubted',
  'law-broken',
  'blocked',
  'found',
])
/** The types that are questions to the owner, and get a number. */
const QUESTIONS: ReadonlySet<WorkEventType> = new Set(['awaiting-owner', 'law-proposal'])

/** The number of a question to the owner (`awaiting-owner`, `law-proposal`), when it has one. */
export function questionNumber(event: WorkEvent): number | undefined {
  return 'q' in event ? event.q : undefined
}

/** Whether an event is a question to the owner that has no number yet: it gets one when it is written. */
export function isQuestionToNumber(event: WorkEvent): boolean {
  return QUESTIONS.has(event.type) && questionNumber(event) === undefined
}

/** Why `value` is not of `field`'s kind, or none. */
function wrongValue(value: unknown, field: EventField): string | undefined {
  switch (field.kind) {
    case 'text': {
      if (typeof value !== 'string' || !value.trim()) {
        return 'is not a text'
      }
      if (field.values && !field.values.includes(value)) {
        return `is "${value}", not one of ${field.values.join(', ')}`
      }
      return undefined
    }
    case 'number': {
      return Number.isInteger(value) ? undefined : 'is not a whole number'
    }
    case 'texts': {
      return Array.isArray(value) &&
        value.every((one) => {
          return typeof one === 'string' && one.trim()
        })
        ? undefined
        : 'is not a list of texts'
    }
    case 'numbers': {
      return Array.isArray(value) &&
        value.every((one) => {
          return Number.isInteger(one) && one > 0
        })
        ? undefined
        : 'is not a list of whole numbers'
    }
  }
}

/** `input` as an event to write, or a throw that names the type and the field that is missing, unknown or of the wrong kind. */
export function checkedEvent(input: unknown): NewWorkEvent {
  if (!isObject(input)) {
    throw new Error('an event is an object')
  }
  const type = input.type
  if (typeof type !== 'string' || !Object.hasOwn(EVENT_FIELDS, type)) {
    throw new Error(`"${String(type)}" is no type of event (${Object.keys(EVENT_FIELDS).join(', ')})`)
  }
  // The cast holds because EVENT_FIELDS has the key
  const fields: Readonly<Record<string, EventField>> = { ...BASE_FIELDS, ...EVENT_FIELDS[type as WorkEventType] }
  for (const key of Object.keys(input)) {
    if (key !== 'type' && !Object.hasOwn(fields, key)) {
      throw new Error(`${type}: ${key} is not a field of it (${Object.keys(fields).join(', ')})`)
    }
  }
  for (const [key, field] of Object.entries(fields)) {
    const value = input[key]
    if (value === undefined) {
      if (field.required) {
        throw new Error(`${type}: ${key} is missing`)
      }
      continue
    }
    const wrong = wrongValue(value, field)
    if (wrong) {
      throw new Error(`${type}: ${key} ${wrong}`)
    }
  }
  // The cast holds while EVENT_FIELDS gives each type the fields its type above has: each was checked against it
  return input as unknown as NewWorkEvent
}

/** The ids the `settled` events of `events` name. */
const settledIds = (events: readonly WorkEvent[]) => {
  return new Set(
    events.flatMap((event) => {
      return event.type === 'settled' ? [event.event] : []
    })
  )
}

/**
 * Whether an event is a doubt or a breach of a law that has since been repealed: history, with nothing left to settle.
 * A proposal is not: one that names a repealed law asks the owner something still (to make it again, say).
 */
function ofARepealedLaw(event: WorkEvent, laws: readonly Law[]): boolean {
  return event.type === 'law-doubted' || event.type === 'law-broken'
    ? Boolean(
        laws.find((law) => {
          return law.number === event.law
        })?.repealed
      )
    : false
}

/** The events that stay open until settled (`awaiting-owner`, `deferred`, `law-proposal`, `law-doubted`, `law-broken`, `blocked`, `found`) and that no `settled` names; a doubt or a breach of a repealed law is not open. */
export function openMatters(events: readonly WorkEvent[], laws: readonly Law[]): WorkEvent[] {
  const settled = settledIds(events)
  return events.filter((event) => {
    return TO_SETTLE.has(event.type) && !settled.has(event.id) && !ofARepealedLaw(event, laws)
  })
}

/** The question with the number `q`, and the event that settled it if one did. */
export function questionOf(
  events: readonly WorkEvent[],
  q: number
): { event: WorkEvent; settled?: WorkEvent } | undefined {
  const event = events.find((one) => {
    return QUESTIONS.has(one.type) && (one as { q?: number }).q === q
  })
  if (!event) {
    return undefined
  }
  const settled = events.find((one) => {
    return one.type === 'settled' && one.event === event.id
  })
  return settled ? { event, settled } : { event }
}

/** A question as it reads now: its own words, with what each `question-reworded` of it said anew laid over them, the newest last. */
export function questionAsNow<T extends WorkEvent & { type: 'awaiting-owner' }>(
  events: readonly WorkEvent[],
  asked: T
): T {
  if (asked.q === undefined) {
    return asked
  }
  const name = `q${asked.q}`
  let now: T = asked
  for (const event of events) {
    if (event.type !== 'question-reworded' || event.of.trim().toLowerCase() !== name) {
      continue
    }
    const said: Record<string, unknown> = {}
    for (const word of QUESTION_WORDS) {
      if (event[word] !== undefined) {
        said[word] = event[word]
      }
    }
    // New options without their words: the old words belong to the old options, and a button would copy a wrong one
    const { says: _old, ...kept } = now
    now = { ...(event.options !== undefined && event.says === undefined ? (kept as T) : now), ...said }
  }
  return now
}

/** Whether an answer is itself a question (it ends in a question mark): the owner asks back, and nothing is settled. */
export const asksBack = (reply: string) => {
  return /\?\s*$/.test(reply)
}

/** The lines of a message that answer a question. */
export function answersIn(message: string): { q: number; answer: string }[] {
  return message.split(/\r?\n/).flatMap((line) => {
    const match = /^\s*Q(\d+)(?::\s*|\s+)(\S.*?)\s*$/i.exec(line)
    return match ? [{ q: Number(match[1]), answer: match[2]! }] : []
  })
}

/** What the hooks record of a session and of an agent: of use while it is new, and with no piece of work nothing ever closes it. */
const PASSING: ReadonlySet<WorkEventType> = new Set([
  'session-started',
  'agent-dispatched',
  'agent-joined',
  'agent-reported',
])

/**
 * `events` without what is over for more than a week before `now` (only what is open is kept at hand): those of a
 * piece of work closed that long ago; and, of the events that name no
 * piece (nothing closes those, so they would stay for ever), what the hooks record of sessions and agents once it is
 * that old, a thing to settle that was settled that long ago, with the event that settled it, the settling of a thing
 * of such a closed piece, and an order that a later one replaced that long ago. A thing to settle that is still open
 * stays, however old.
 */
export function withoutLongClosed(events: readonly WorkEvent[], now: number): WorkEvent[] {
  const old = (event: WorkEvent) => {
    return now - Date.parse(event.at) > WEEK_MS
  }
  const closed = new Set(
    events.flatMap((event) => {
      return event.type === 'work-closed' && event.work && old(event) ? [event.work] : []
    })
  )
  const byId = new Map(
    events.map((event) => {
      return [event.id, event]
    })
  )
  // A settled thing and its settling go together, when neither names a piece and the settling is old
  const settledLongAgo = new Set(
    events.flatMap((event) => {
      if (event.type !== 'settled' || event.work || !old(event)) {
        return []
      }
      return byId.get(event.event)?.work ? [] : [event.id, event.event]
    })
  )
  const latestOrder = events.findLast((event) => {
    return event.type === 'order-set'
  })
  return events.filter((event) => {
    if (event.work) {
      return !closed.has(event.work)
    }
    if (PASSING.has(event.type)) {
      return !old(event)
    }
    if (event.type === 'settled' && closed.has(byId.get(event.event)?.work ?? '')) {
      return false
    }
    if (event.type === 'order-set') {
      return event === latestOrder || !old(event)
    }
    return !settledLongAgo.has(event.id)
  })
}
