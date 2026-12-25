/**
 * The law form's fields as the owner types them, and the bodies the law routes take from them. Pure: the form sends
 * exactly what a route takes; the number and the date made are the server's, and so is every check.
 */
import type { Law } from '../../../src/laws/lawBook'
import { toError } from '@bemoje/object/toError'

type Severity = Law['severity']
type Enforcer = Law['enforced']['by']

/** A law as the form holds it: every field a text, so each can be typed into. */
export type LawFields = {
  law: string
  when: { when: string; reason: string; check: string }[]
  unless: { when: string; reason: string }[]
  severity: '' | Severity
  consequence: string
  by: Enforcer
  through: string
}

/** A situation as the form holds it. */
export type SituationFields = { name: string; what: string; seenBy: string }

/** The severities a law may have, in the form's order, with what each costs when the law is broken. */
export const SEVERITIES: readonly { readonly id: Severity; readonly label: string; readonly costs: string }[] = [
  { id: 'IRREVERSIBLE', label: 'Irreversible', costs: 'cannot be undone' },
  { id: 'COSTLY', label: 'Costly', costs: 'hours lost' },
  { id: 'UNTIDY', label: 'Untidy', costs: 'a mess' },
]

/** How a law is enforced: by the reader, a reminder or a refusal, in the form's words. */
export const ENFORCERS: readonly { readonly id: Enforcer; readonly label: string }[] = [
  { id: 'reader', label: 'the reader' },
  { id: 'reminder', label: 'a reminder' },
  { id: 'refusal', label: 'a refusal' },
]

/** The fields of a new law: one blank situation, kept by the reader. */
export function emptyLawFields(): LawFields {
  return {
    law: '',
    when: [{ when: '', reason: '', check: '' }],
    unless: [],
    severity: '',
    consequence: '',
    by: 'reader',
    through: '',
  }
}

/** The law as the book has it, to be said anew; `words` replaces its sentence (a proposal's text). */
export function fieldsOfLaw(law: Law, words?: string): LawFields {
  return {
    law: words ?? law.law,
    when: law.when.map((one) => {
      return { ...one }
    }),
    unless: law.unless.map((one) => {
      return { when: one.when, reason: one.reason ?? '' }
    }),
    severity: law.severity,
    consequence: law.consequence,
    by: law.enforced.by,
    through: law.enforced.through ?? '',
  }
}

/** The fields of a new situation, named `name` when the law form gave one. */
export function emptySituation(name = ''): SituationFields {
  return { name, what: '', seenBy: '' }
}

function isBlank(...texts: string[]): boolean {
  return texts.every((text) => {
    return !text.trim()
  })
}

/** The law as the server takes it: what is blank is left out, and the server says what is missing. */
function lawBodyOf(fields: LawFields): Record<string, unknown> {
  const through = fields.through.trim()
  return {
    law: fields.law.trim(),
    when: fields.when
      .filter((one) => {
        return !isBlank(one.when, one.reason, one.check)
      })
      .map((one) => {
        return { when: one.when.trim(), reason: one.reason.trim(), check: one.check.trim() }
      }),
    unless: fields.unless
      .filter((one) => {
        return !isBlank(one.when, one.reason)
      })
      .map((one) => {
        const reason = one.reason.trim()
        return { when: one.when.trim(), ...(reason ? { reason } : {}) }
      }),
    ...(fields.severity ? { severity: fields.severity } : {}),
    consequence: fields.consequence.trim(),
    enforced: { by: fields.by, ...(fields.by !== 'reader' && through ? { through } : {}) },
  }
}

/** The body of `POST /api/laws/new`. */
export function newLawBody(fields: LawFields): Record<string, unknown> {
  return { law: lawBodyOf(fields) }
}

/** The body of `POST /api/laws/change`. */
export function changedLawBody(number: number, fields: LawFields): Record<string, unknown> {
  return { number, law: lawBodyOf(fields) }
}

/** The body of `POST /api/laws/repeal`. */
export function repealedLawBody(number: number, why: string): Record<string, unknown> {
  return { number, why: why.trim() }
}

/** The body of `POST /api/laws/situation`. */
export function newSituationBody(fields: SituationFields): Record<string, unknown> {
  return { name: fields.name.trim(), what: fields.what.trim(), seenBy: fields.seenBy.trim() }
}

function hasTextFields(value: unknown, names: readonly string[]): value is Readonly<Record<string, unknown>> {
  return (
    typeof value === 'object' &&
    value !== null &&
    names.every((name) => {
      return typeof (value as Readonly<Record<string, unknown>>)[name] === 'string'
    })
  )
}

function isListOfTextFields(value: unknown, names: readonly string[]): boolean {
  return (
    Array.isArray(value) &&
    value.every((one) => {
      return hasTextFields(one, names)
    })
  )
}

/** A kept draft, read back: none when it is not a law form's fields. */
export function parseLawFieldsDraft(text: string | undefined): LawFields | undefined {
  const kept = jsonOrNone(text)
  return isLawFields(kept) ? kept : undefined
}

/** A kept draft of a situation, read back: none when it is not one. */
export function parseSituationDraft(text: string | undefined): SituationFields | undefined {
  const kept = jsonOrNone(text)
  return isSituationFields(kept) ? kept : undefined
}

/** What a draft's text holds; none for none, or for a text that is no JSON. */
function jsonOrNone(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? 'null')
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw toError(error)
    }
    return undefined
  }
}

function isLawFields(value: unknown): value is LawFields {
  return (
    hasTextFields(value, ['law', 'severity', 'consequence', 'through']) &&
    isListOfTextFields(value.when, ['when', 'reason', 'check']) &&
    isListOfTextFields(value.unless, ['when', 'reason']) &&
    (value.severity === '' ||
      SEVERITIES.some((one) => {
        return one.id === value.severity
      })) &&
    ENFORCERS.some((one) => {
      return one.id === value.by
    })
  )
}

function isSituationFields(value: unknown): value is SituationFields {
  return hasTextFields(value, ['name', 'what', 'seenBy'])
}
