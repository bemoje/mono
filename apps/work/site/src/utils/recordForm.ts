/**
 * The form that records an event, drawn from the table of the fields of each type that `GET /api/site` gives
 * (`eventFields`), so a field added to a type shows without a change here: the words below only name what the
 * frame names, and a field or kind without words shows under its own name. The server checks everything again.
 */
import type { SiteEventField } from '../../../src/server/siteFacts'
import type { SiteOrder } from '../../../src/server/siteFacts'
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
  'decision': 'Decision',
  'note': 'Note',
  'deferred': 'Put off',
  'blocked': 'Blocked',
  'found': 'Found',
  'order-set': 'Order',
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
  'order-set.list': 'The order, one line each',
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

/**
 * What a field holds before the owner types in it: its first value when it is chosen from values, and for the order
 * the lines of Up next, which the new order is made from.
 *
 * @param order - The order of the site's data; none while no order is set.
 */
export function startTextOf(type: string, field: RecordField, order: SiteOrder | undefined): string {
  if (field.values.length > 0) {
    return field.values[0]?.value ?? ''
  }
  if (type === 'order-set' && field.name === 'list') {
    return (order?.upNext ?? [])
      .map((line) => {
        return line.text
      })
      .join('\n')
  }
  return ''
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

/**
 * The body of `POST /api/events`: the type, the fields that hold something, and the piece (by its handle) when the
 * event is of one. Who wrote it is the server's to say.
 */
export function eventBody(
  type: string,
  form: { readonly fields: readonly RecordField[]; readonly texts: Readonly<Record<string, string>> },
  pieceHandle: string | undefined
): Record<string, unknown> {
  const { fields, texts } = form
  const sent = fields.flatMap((field): [string, unknown][] => {
    const value = sentValueOf(field, texts[field.name] ?? '')
    return value === undefined ? [] : [[field.name, value]]
  })
  return { type, ...Object.fromEntries(sent), ...(pieceHandle ? { work: pieceHandle } : {}) }
}
