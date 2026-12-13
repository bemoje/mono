/**
 * One table, `EVENT_FIELDS`, says each type's fields and which are required: `checkedEvent` reads it, and so do the
 * options of `yarn work event` (../commands/eventCommands.ts).
 */
import { EVENT_WRITERS } from './workEvent'
import type { NewWorkEvent } from './workEvent'
import { PIECE_OUTCOMES } from './workEvent'
import { QUESTION_KINDS } from './workEvent'
import { SETTLED_HOWS } from './workEvent'
import type { WorkEventType } from './workEvent'
import { isObject } from '@bemoje/is/isObject'

/** What a field holds: text, a whole number, a list of texts or of whole numbers. */
type FieldKind = 'text' | 'number' | 'texts' | 'numbers'

export interface EventField {
  readonly kind: FieldKind
  readonly required?: true
  /** The only values it may take. */
  readonly values?: readonly string[]
}

const OPTIONAL_TEXT = { kind: 'text' } as const
const REQUIRED_TEXT = { kind: 'text', required: true } as const
const OPTIONAL_NUMBER = { kind: 'number' } as const

/** The fields every event may have; `by` it must. */
const BASE_FIELDS: Readonly<Record<string, EventField>> = {
  by: { kind: 'text', required: true, values: EVENT_WRITERS },
  work: OPTIONAL_TEXT,
  agent: OPTIONAL_TEXT,
  session: OPTIONAL_TEXT,
}

/** Each type's own fields, and which are required: the one table. */
export const EVENT_FIELDS: Readonly<Record<WorkEventType, Readonly<Record<string, EventField>>>> = {
  'session-started': { how: REQUIRED_TEXT },
  'work-opened': { title: REQUIRED_TEXT, tasks: { kind: 'numbers' } },
  'agent-dispatched': { what: REQUIRED_TEXT, role: OPTIONAL_TEXT, kind: OPTIONAL_TEXT, model: OPTIONAL_TEXT },
  'agent-joined': { role: REQUIRED_TEXT, what: OPTIONAL_TEXT },
  'agent-reported': { did: REQUIRED_TEXT, needs: OPTIONAL_TEXT, kind: OPTIONAL_TEXT },
  'work-closed': { outcome: { kind: 'text', required: true, values: PIECE_OUTCOMES } },
  'awaiting-owner': {
    q: OPTIONAL_NUMBER,
    question: REQUIRED_TEXT,
    options: { kind: 'texts', required: true },
    says: { kind: 'texts' },
    pick: OPTIONAL_TEXT,
    kind: { kind: 'text', values: QUESTION_KINDS },
    why: OPTIONAL_TEXT,
    how: OPTIONAL_TEXT,
    holdsUp: OPTIONAL_TEXT,
  },
  'question-reworded': {
    of: REQUIRED_TEXT,
    question: OPTIONAL_TEXT,
    options: { kind: 'texts' },
    says: { kind: 'texts' },
    pick: OPTIONAL_TEXT,
    kind: { kind: 'text', values: QUESTION_KINDS },
    why: OPTIONAL_TEXT,
    how: OPTIONAL_TEXT,
    holdsUp: OPTIONAL_TEXT,
  },
  'deferred': { what: REQUIRED_TEXT, until: REQUIRED_TEXT },
  'law-proposal': {
    q: OPTIONAL_NUMBER,
    change: { kind: 'text', required: true, values: ['new', 'change', 'repeal'] },
    law: OPTIONAL_NUMBER,
    text: REQUIRED_TEXT,
    reason: REQUIRED_TEXT,
  },
  'law-doubted': { law: { kind: 'number', required: true }, missing: REQUIRED_TEXT },
  'law-broken': { law: { kind: 'number', required: true }, what: REQUIRED_TEXT, done: REQUIRED_TEXT },
  'blocked': { on: REQUIRED_TEXT },
  'found': { where: REQUIRED_TEXT, what: REQUIRED_TEXT },
  'settled': {
    event: REQUIRED_TEXT,
    how: { kind: 'text', required: true, values: SETTLED_HOWS },
    answer: OPTIONAL_TEXT,
  },
  'decision': {
    what: REQUIRED_TEXT,
    who: { kind: 'text', required: true, values: ['owner', 'lead'] },
    why: REQUIRED_TEXT,
  },
  'order-set': { list: { kind: 'texts', required: true } },
  'note': { text: REQUIRED_TEXT },
  'task-done': { work: REQUIRED_TEXT, task: { kind: 'number', required: true }, why: REQUIRED_TEXT },
  'commit-placed': { work: REQUIRED_TEXT, commit: REQUIRED_TEXT, task: OPTIONAL_NUMBER },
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
    const problem = fieldValueProblem(value, field)
    if (problem) {
      throw new Error(`${type}: ${key} ${problem}`)
    }
  }
  // The cast holds while EVENT_FIELDS gives each type the fields its type in ./workEvent.ts has: each was checked against it
  return input as unknown as NewWorkEvent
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
