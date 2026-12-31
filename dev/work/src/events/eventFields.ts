import { EVENT_WRITERS } from './writtenEvent'
import { GATES } from './writtenEvent'
import { HOLD_STARTS } from './writtenEvent'
import type { NewEvent } from './writtenEvent'
import { OWNER_APPROVALS } from './writtenEvent'
import { CLOSE_OUTCOMES } from './writtenEvent'
import { QUESTION_KINDS } from './writtenEvent'
import { SETTLED_HOWS } from './writtenEvent'
import type { EventType } from './writtenEvent'
import { isObject } from '@bemoje/is/isObject'
import { keysOf } from '@bemoje/iter/keysOf'
import { hasOwn } from '@bemoje/object/hasOwn'

// What a field holds: text, a whole number, a list of texts or of whole numbers
type FieldKind = 'text' | 'number' | 'texts' | 'numbers'

export interface EventField {
  readonly kind: FieldKind
  readonly required?: true
  /** The only values it may take. */
  readonly values?: readonly string[]
  /** The most texts a list of them holds, and why. */
  readonly limit?: { readonly max: number; readonly why: string }
}

/** The fields of an event, by name. */
export type EventFields = Readonly<Record<string, EventField>>

const OPTIONAL_TEXT = { kind: 'text' } as const
const REQUIRED_TEXT = { kind: 'text', required: true } as const
const OPTIONAL_NUMBER = { kind: 'number' } as const
const REQUIRED_NUMBER = { kind: 'number', required: true } as const
const OPTIONAL_TEXTS = { kind: 'texts' } as const

/** The most options a question has. */
export const QUESTION_OPTIONS_MAX = 4
const QUESTION_OPTIONS = {
  kind: 'texts',
  limit: {
    max: QUESTION_OPTIONS_MAX,
    why: 'the chat prompt takes no more, and the owner is never sent to the site to answer',
  },
} as const

// The fields every event may have; who recorded it, it must
const BASE_FIELDS = {
  /** Who recorded it. */
  by: { kind: 'text', required: true, values: EVENT_WRITERS },
  /** The work's handle. */
  work: OPTIONAL_TEXT,
  /** The task's handle: an event is of a work or of a task, never of both. */
  task: OPTIONAL_TEXT,
  /** The agent's ID, as Claude Code gives it. */
  agent: OPTIONAL_TEXT,
  session: OPTIONAL_TEXT,
} as const satisfies EventFields

// What a question says, each part of which a `question-reworded` may say anew
const QUESTION_PARTS = {
  /** One line that reads cold, with no news of the moment in it: the news goes in the reason it is asked. */
  question: OPTIONAL_TEXT,
  /** What each option means, one line each. */
  options: QUESTION_OPTIONS,
  /** What the owner types for each option, a word or two, in the options' order. */
  says: OPTIONAL_TEXTS,
  pick: OPTIONAL_TEXT,
  /** A choice, or something only the owner can do or confirm. */
  kind: { kind: 'text', values: QUESTION_KINDS },
  why: OPTIONAL_TEXT,
  /** An action's steps: the command, the page. */
  how: OPTIONAL_TEXT,
  /** What is held up or wrong while it is open. */
  holdsUp: OPTIONAL_TEXT,
} as const satisfies EventFields

/** The fields of a question that may be said anew. */
export const REWORDABLE_FIELDS: readonly (keyof typeof QUESTION_PARTS)[] = keysOf(QUESTION_PARTS)

// Each type's own fields, and which are required: the one table, of the
// narrowest type, from which the type of each event is made
const FIELDS_OF_TYPE = {
  'session-started': { how: REQUIRED_TEXT },
  'work-opened': {
    title: REQUIRED_TEXT,
    /** What it came from: the handle of a work or a task, or the id of an event. */
    from: OPTIONAL_TEXT,
  },
  'task-opened': { task: REQUIRED_TEXT, title: REQUIRED_TEXT },
  'agent-dispatched': {
    what: REQUIRED_TEXT,
    role: OPTIONAL_TEXT,
    /** The kind of agent, as Claude Code names it (`general-purpose`). */
    kind: OPTIONAL_TEXT,
    model: OPTIONAL_TEXT,
    /** Claude Code's ID of the call that starts the agent: the agent's join finds its work or task by it. */
    call: OPTIONAL_TEXT,
  },
  'agent-joined': { role: REQUIRED_TEXT, what: OPTIONAL_TEXT, model: OPTIONAL_TEXT },
  'agent-reported': { did: REQUIRED_TEXT, needs: OPTIONAL_TEXT, kind: OPTIONAL_TEXT },
  'work-closed': { outcome: { kind: 'text', required: true, values: CLOSE_OUTCOMES } },
  /** The dev of the origin has the work in it: the sha is that of the tip its branch had. */
  'work-landed': { work: REQUIRED_TEXT, head: REQUIRED_TEXT },
  'task-closed': { task: REQUIRED_TEXT, outcome: { kind: 'text', required: true, values: CLOSE_OUTCOMES } },
  // Its question and options are required. A key written again after the spread
  // keeps the spread's place, so the command's options keep their order
  'awaiting-owner': {
    q: OPTIONAL_NUMBER,
    ...QUESTION_PARTS,
    question: REQUIRED_TEXT,
    options: { ...QUESTION_OPTIONS, required: true },
    /** The approval of its work it asks for: only `yarn work` asks one, by itself. */
    approval: { kind: 'text', values: OWNER_APPROVALS },
  },
  /** A question said anew, in part or in whole: what it names replaces the question's own, the newest last. */
  'question-reworded': {
    /** The question, by its number: `'Q15'`. */
    of: REQUIRED_TEXT,
    ...QUESTION_PARTS,
  },
  'deferred': { what: REQUIRED_TEXT, until: REQUIRED_TEXT },
  /** A work or a task waits, with nothing more started on it, until it is started. The last one said counts. */
  'held': { until: REQUIRED_TEXT, starts: { kind: 'text', required: true, values: HOLD_STARTS } },
  /** A thing to do later that has no spec, no work and no task yet, and the words that start it. */
  'queued': { queued: REQUIRED_TEXT, title: REQUIRED_TEXT, start: REQUIRED_TEXT },
  /**
   * The owner asks on the site that a held work or task, or a queued item, be started; or that something left open, by
   * the id of its event, be started as a work: such an asking names no work and no task.
   */
  'start-asked': { queued: OPTIONAL_TEXT, event: OPTIONAL_TEXT },
  /** The hold of a work or a task is over; or a queued item is started, as the work or task it names, if any. */
  'started': { queued: OPTIONAL_TEXT },
  'law-proposal': {
    q: OPTIONAL_NUMBER,
    change: { kind: 'text', required: true, values: ['new', 'change', 'repeal'] },
    law: OPTIONAL_NUMBER,
    text: REQUIRED_TEXT,
    reason: REQUIRED_TEXT,
  },
  'law-doubted': { law: REQUIRED_NUMBER, missing: REQUIRED_TEXT },
  'law-broken': { law: REQUIRED_NUMBER, what: REQUIRED_TEXT, done: REQUIRED_TEXT },
  'blocked': { on: REQUIRED_TEXT },
  'found': { where: REQUIRED_TEXT, what: REQUIRED_TEXT },
  'settled': {
    /** The id of the event that is over. */
    event: REQUIRED_TEXT,
    how: { kind: 'text', required: true, values: SETTLED_HOWS },
    answer: OPTIONAL_TEXT,
  },
  'decision': {
    what: REQUIRED_TEXT,
    who: { kind: 'text', required: true, values: ['owner', 'lead'] },
    why: REQUIRED_TEXT,
  },
  'note': { text: REQUIRED_TEXT },
  /** A subtask of the work's definition finished with no commit that names it. */
  'subtask-done': { work: REQUIRED_TEXT, subtask: REQUIRED_NUMBER, why: REQUIRED_TEXT },
  /**
   * A commit of the work with no `Subtask:` line: it carries the subtask the event gives, or none when it gives
   * none.
   */
  'commit-placed': { work: REQUIRED_TEXT, commit: REQUIRED_TEXT, subtask: OPTIONAL_NUMBER },
  /**
   * A gate passed on the working tree: the gate's script records it (`yarn work gate-passed`), with what git says.
   */
  'gate-passed': {
    gate: { kind: 'text', required: true, values: GATES },
    /** The sha of HEAD where it ran. */
    head: REQUIRED_TEXT,
    /** The sha of the tree it passed on, as `git add --all` would commit it; none in an event from before it was recorded. */
    tree: OPTIONAL_TEXT,
    branch: OPTIONAL_TEXT,
  },
} as const satisfies Readonly<Record<string, EventFields>>

/** The fields every event may have, as their type, which each event's type takes them from. */
export type BaseFields = typeof BASE_FIELDS

/** The table as its type: the type of each event is made from it. */
export type FieldsOfType = typeof FIELDS_OF_TYPE

/**
 * Each type's own fields, and which are required, as their readers take them:
 * any field of any kind. The type of each event, the check of an event and the
 * options of `yarn work event` follow from this one table.
 */
export const EVENT_FIELDS: Readonly<Record<EventType, EventFields>> = FIELDS_OF_TYPE

/** Whether `type` is a type of event this code knows: a stored event of a type that is gone is not. */
export function isEventType(type: unknown): type is EventType {
  return typeof type === 'string' && hasOwn(EVENT_FIELDS, type)
}

/**
 * `input` as an event to write, or a throw that names the type and the field that is missing, unknown or of the wrong
 * kind, or says that it names both a work and a task.
 */
export function checkedEvent(input: unknown): NewEvent {
  if (!isObject(input)) {
    throw new Error('an event is an object')
  }
  const type = input.type
  if (!isEventType(type)) {
    throw new Error(`"${String(type)}" is no type of event (${Object.keys(EVENT_FIELDS).join(', ')})`)
  }
  const fields: EventFields = { ...BASE_FIELDS, ...EVENT_FIELDS[type] }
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
    const problem = fieldValueProblem(value, field)
    if (problem) {
      throw new Error(`${type}: ${key} ${problem}`)
    }
  }
  if (input.work !== undefined && input.task !== undefined) {
    throw new Error(`${type}: it names a work and a task, and an event is of one of them`)
  }
  // Not required in the table: a question written without one is still read
  if (type === 'awaiting-owner' && input.pick === undefined) {
    throw new Error(`${type}: pick is missing: a question always has a pick, the recommended option first`)
  }
  // The cast holds because the type of a new event is made from the same table,
  // and each field was checked against it
  return input as unknown as NewEvent
}

// Why `value` is not of the field's kind, or none
function fieldValueProblem(value: unknown, field: EventField): string | undefined {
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
      return textsProblem(value, field)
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

function textsProblem(value: unknown, { limit }: EventField): string | undefined {
  const isTexts =
    Array.isArray(value) &&
    value.every((one) => {
      return typeof one === 'string' && one.trim()
    })
  if (!isTexts) {
    return 'is not a list of texts'
  }
  if (limit && value.length > limit.max) {
    return `holds ${value.length}, at most ${limit.max}: ${limit.why}`
  }
  return undefined
}
