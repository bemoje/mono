/**
 * The form that records an event, drawn from the table of the fields of each type that `GET /api/site` gives
 * (`eventFields`), so a field added to a type shows without a change here: the words below only name what the
 * frame names, and a field or kind without words shows under its own name. The server checks everything again.
 */
import type { SiteEventField } from '../../../src/server/siteFacts'
import { DIGITS } from './keyTable'

/** The fields of each type that the site records, as the site's data gives them. */
type EventFieldTable = Readonly<Record<string, Readonly<Record<string, SiteEventField>>>>

/** A kind of event, as the form names it, with the key that chooses it. */
type RecordKind = { readonly type: string; readonly title: string; readonly key: string }

/** A field of a kind: its name, its words, what it holds and the values it may take. */
export type RecordField = {
  readonly name: string
  readonly label: string
  readonly valueType: SiteEventField['kind']
  readonly isRequired: boolean
  readonly values: readonly { readonly value: string; readonly words: string }[]
}

const KIND_TITLES: Readonly<Record<string, string>> = {
  decision: 'Decision',
  note: 'Note',
  deferred: 'Put off',
  blocked: 'Blocked',
  found: 'Found',
}

const FIELD_LABELS: Readonly<Record<string, string>> = {
  'decision.what': 'What was decided',
  'decision.why': 'Why',
  'decision.who': 'Whose call',
  'note.text': 'The note',
  'deferred.what': 'What is put off',
  'deferred.until': 'Until when',
  'blocked.on': 'What it is blocked on',
  'found.where': 'Where',
  'found.what': 'What was found',
}

const VALUE_WORDS: Readonly<Record<string, string>> = {
  'decision.who.owner': 'mine',
  'decision.who.lead': "Claude's, I agree",
}

function capitalized(word: string): string {
  return `${word.charAt(0).toUpperCase()}${word.slice(1)}`
}

/** The kinds the site records, in the table's order, each with the key that chooses it. */
export function recordKindsOf(table: EventFieldTable): RecordKind[] {
  return Object.keys(table)
    .slice(0, DIGITS.length)
    .map((type, index) => {
      return { type, title: KIND_TITLES[type] ?? capitalized(type), key: String(index + 1) }
    })
}

/** The fields of a kind, in the table's order. */
export function recordFieldsOf(type: string, table: EventFieldTable): RecordField[] {
  return Object.entries(table[type] ?? {}).map(([name, field]) => {
    return {
      name,
      label: FIELD_LABELS[`${type}.${name}`] ?? capitalized(name),
      valueType: field.kind,
      isRequired: field.required === true,
      values: (field.values ?? []).map((value) => {
        return { value, words: VALUE_WORDS[`${type}.${name}.${value}`] ?? value }
      }),
    }
  })
}

/** What a field holds before the owner types in it: its first value when it is chosen from values. */
export function startTextOf(field: RecordField): string {
  return field.values[0]?.value ?? ''
}

function nonEmptyLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => {
      return line.trim()
    })
    .filter(Boolean)
}

/** What a field's text sends, as its kind; none when it is empty. */
function sentValueOf(field: RecordField, text: string): unknown {
  const typed = text.trim()
  if (!typed) {
    return undefined
  }
  switch (field.valueType) {
    case 'text': {
      return typed
    }
    case 'number': {
      return Number(typed)
    }
    case 'texts': {
      return nonEmptyLines(typed)
    }
    case 'numbers': {
      return nonEmptyLines(typed).map(Number)
    }
  }
}

/** Whether every required field holds something. */
export function areRequiredFieldsFilled(
  fields: readonly RecordField[],
  texts: Readonly<Record<string, string>>
): boolean {
  return fields.every((field) => {
    return !field.isRequired || sentValueOf(field, texts[field.name] ?? '') !== undefined
  })
}

/** The work or the task an event is of, by its handle. */
export type EventOwner = { readonly kind: 'work' | 'task'; readonly handle: string }

/**
 * The body of `POST /api/events`: the type, the fields that hold something, and the work or task (by its handle) when
 * the event is of one. Who wrote it is the server's to say.
 */
export function eventBody(
  type: string,
  form: { readonly fields: readonly RecordField[]; readonly texts: Readonly<Record<string, string>> },
  owner: EventOwner | undefined
): Record<string, unknown> {
  const { fields, texts } = form
  const sent = fields.flatMap((field): [string, unknown][] => {
    const value = sentValueOf(field, texts[field.name] ?? '')
    return value === undefined ? [] : [[field.name, value]]
  })
  return { type, ...Object.fromEntries(sent), ...(owner ? { [owner.kind]: owner.handle } : {}) }
}
