/**
 * One table, `EVENT_FIELDS`, says each type's fields and which are required: the type of each event follows from it
 * (./writtenEvent.ts), `checkedEvent` reads it, and so do the options of `yarn work event` (../commands/eventCommands.ts).
 */
import { EVENT_WRITERS } from './writtenEvent'
import { GATES } from './writtenEvent'
import type { NewEvent } from './writtenEvent'
import { OWNER_APPROVALS } from './writtenEvent'
import { CLOSE_OUTCOMES } from './writtenEvent'
import { QUESTION_KINDS } from './writtenEvent'
import { SETTLED_HOWS } from './writtenEvent'
import type { EventType } from './writtenEvent'
import { isObject } from '@bemoje/is/isObject'
import { keysOf } from '@bemoje/iter/keysOf'
import { hasOwn } from '@bemoje/object/hasOwn'

/** What a field holds: text, a whole number, a list of texts or of whole numbers. */
type FieldKind = 'text' | 'number' | 'texts' | 'numbers'

export interface EventField {
  readonly kind: FieldKind
  readonly required?: true
  /** The only values it may take. */
  readonly values?: readonly string[]
}

/** The fields of an event, by name. */
export type EventFields = Readonly<Record<string, EventField>>

const OPTIONAL_TEXT = { kind: 'text' } as const
const REQUIRED_TEXT = { kind: 'text', required: true } as const
const OPTIONAL_NUMBER = { kind: 'number' } as const
const REQUIRED_NUMBER = { kind: 'number', required: true } as const
const OPTIONAL_TEXTS = { kind: 'texts' } as const
const REQUIRED_TEXTS = { kind: 'texts', required: true } as const

/** The fields every event may have; `by` it must. */
const BASE_FIELDS = {
  /** Who recorded it: one of `EVENT_WRITERS`. */
  by: { kind: 'text', required: true, values: EVENT_WRITERS },
  /** The work's handle. */
  work: OPTIONAL_TEXT,
  /** The task's handle: an event is of a work or of a task, never of both. */
  task: OPTIONAL_TEXT,
  /** The agent's ID, as Claude Code gives it. */
  agent: OPTIONAL_TEXT,
  session: OPTIONAL_TEXT,
} as const satisfies EventFields

/** What a question says, each part of which a `question-reworded` may say anew. */
const QUESTION_PARTS = {
  /** One line that reads cold, with no news of the moment in it: the news goes in `why`. */
  question: OPTIONAL_TEXT,
  /** What each option means, one line each. */
  options: OPTIONAL_TEXTS,
  /** What the owner types for each option, a word or two, in the order of `options`. */
  says: OPTIONAL_TEXTS,
  pick: OPTIONAL_TEXT,
  /** A choice (`decision`), or something only the owner can do or confirm (`action`). */
  kind: { kind: 'text', values: QUESTION_KINDS },
  why: OPTIONAL_TEXT,
  /** An action's steps: the command, the page. */
  how: OPTIONAL_TEXT,
  /** What is held up or wrong while it is open. */
  holdsUp: OPTIONAL_TEXT,
} as const satisfies EventFields

/** The fields of `QUESTION_PARTS`. */
export const REWORDABLE_FIELDS: readonly (keyof typeof QUESTION_PARTS)[] = keysOf(QUESTION_PARTS)

/** Each type's own fields, and which are required: the one table, of the narrowest type, for ./writtenEvent.ts. */
const FIELDS_OF_TYPE = {
  'session-started': { how: REQUIRED_TEXT },
  'work-opened': { title: REQUIRED_TEXT },
  'task-opened': { task: REQUIRED_TEXT, title: REQUIRED_TEXT },
  'agent-dispatched': {
    what: REQUIRED_TEXT,
    role: OPTIONAL_TEXT,
    /** The kind of agent, as Claude Code names it (`general-purpose`, `Explore`). */
    kind: OPTIONAL_TEXT,
    model: OPTIONAL_TEXT,
    /** Claude Code's ID of the `Agent` call (`tool_use_id`): the agent's join finds its work or task by it. */
    call: OPTIONAL_TEXT,
  },
  'agent-joined': { role: REQUIRED_TEXT, what: OPTIONAL_TEXT },
  'agent-reported': { did: REQUIRED_TEXT, needs: OPTIONAL_TEXT, kind: OPTIONAL_TEXT },
  'work-closed': { outcome: { kind: 'text', required: true, values: CLOSE_OUTCOMES } },
  'task-closed': { task: REQUIRED_TEXT, outcome: { kind: 'text', required: true, values: CLOSE_OUTCOMES } },
  // Its question and options are required. A key written again after the spread keeps the spread's place, so the
  // command's options keep their order
  'awaiting-owner': {
    q: OPTIONAL_NUMBER,
    ...QUESTION_PARTS,
    question: REQUIRED_TEXT,
    options: REQUIRED_TEXTS,
    /** The approval of its work it asks for: only `yarn work` asks one, by itself (../works/ownerApprovals.ts). */
    approval: { kind: 'text', values: OWNER_APPROVALS },
  },
  /** A question said anew, in part or in whole: what it names replaces the question's own, the newest last. */
  'question-reworded': {
    /** The question, by its number: `Q15`. */
    of: REQUIRED_TEXT,
    ...QUESTION_PARTS,
  },
  'deferred': { what: REQUIRED_TEXT, until: REQUIRED_TEXT },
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
  /** A commit of the work with no `Subtask:` line: it carries `subtask`, or no subtask when none is given. */
  'commit-placed': { work: REQUIRED_TEXT, commit: REQUIRED_TEXT, subtask: OPTIONAL_NUMBER },
  /** A gate passed on the working tree: the gate's script records it (`yarn work gate-passed`), with what git says. */
  'gate-passed': {
    gate: { kind: 'text', required: true, values: GATES },
    /** The sha of HEAD where it ran. */
    head: REQUIRED_TEXT,
    /** The sha of the tree it passed on (../git/workingTree.ts); none in an event from before it was recorded. */
    tree: OPTIONAL_TEXT,
    branch: OPTIONAL_TEXT,
  },
} as const satisfies Readonly<Record<string, EventFields>>

/** The fields every event may have, as their type: ./writtenEvent.ts makes the part of each event they give from it. */
export type BaseFields = typeof BASE_FIELDS

/** The table as its type: ./writtenEvent.ts makes the type of each event from it. */
export type FieldsOfType = typeof FIELDS_OF_TYPE

/** Each type's own fields, and which are required, as their readers take them: any field of any kind. */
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
  // The cast holds because NewEvent is made from this table (./writtenEvent.ts), and each field was checked against it
  return input as unknown as NewEvent
}

/** Why `value` is not of `field`'s kind, or none. */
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
