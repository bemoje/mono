/**
 * The law book of a repository as a file, `.claude/laws.json`: committed, so the laws have a history and go where
 * the repository goes. The code reads it; the site changes it (../server), and with it `.claude/laws.md`,
 * which CLAUDE.md takes in. Nothing but JSON's own shape is checked by a compiler, so what is read is checked here.
 */
import type { Law } from './lawBook'
import type { LawBook } from './lawBook'
import type { LawDraft } from './lawBook'
import type { LawSeverity } from './lawBook'
import type { Situation } from './lawBook'
import fs from 'node:fs'
import { isObject } from '@bemoje/is/isObject'
import path from 'node:path'
import { toError } from '@bemoje/object/toError'

/** The file, from the root of the checkout. */
export const LAW_BOOK_FILE = '.claude/laws.json'

const LAW_SEVERITIES: readonly LawSeverity[] = ['IRREVERSIBLE', 'COSTLY', 'UNTIDY']
const LAW_ENFORCERS: readonly Law['enforced']['by'][] = ['reader', 'reminder', 'refusal']

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** A field of a law or of the book that is not as it has to be, named by its place. */
class LawFieldProblem extends Error {}

/**
 * Throws that `what` is not as it has to be.
 *
 * @param what - The field, by its place in the file (`laws[0].when`), as every check here names it.
 */
function throwBookProblem(what: string, problem: string): never {
  throw new LawFieldProblem(`${what} ${problem}`)
}

/** Throws that `what`, which is `value`, is missing, or else not as it has to be. */
function throwValueProblem(value: unknown, what: string, problem: string): never {
  return throwBookProblem(what, value === undefined ? 'is missing' : problem)
}

function checkedText(value: unknown, what: string): string {
  return typeof value === 'string' && value.trim() ? value : throwValueProblem(value, what, 'is not a text')
}

function checkedDate(value: unknown, what: string): string {
  return typeof value === 'string' && DATE_PATTERN.test(value)
    ? value
    : throwValueProblem(value, what, 'is not a date, YYYY-MM-DD')
}

function checkedOneOf<Word extends string>(value: unknown, words: readonly Word[], what: string): Word {
  const word = words.find((one) => {
    return one === value
  })
  return word ?? throwValueProblem(value, what, `is ${JSON.stringify(value)}, not one of ${words.join(', ')}`)
}

function checkedList(value: unknown, what: string): unknown[] {
  return Array.isArray(value) ? value : throwValueProblem(value, what, 'is not a list')
}

function checkedObject(value: unknown, what: string): Record<string, unknown> {
  return isObject(value) ? value : throwValueProblem(value, what, 'is not an object')
}

/** A situation's name, which the book has to describe. */
function checkedSituationName(value: unknown, whens: LawBook['whens'], what: string): string {
  const name = checkedText(value, what)
  return Object.hasOwn(whens, name)
    ? name
    : throwBookProblem(what, `is "${name}", which is no situation of the book`)
}

function checkedSituations(value: unknown): Record<string, Situation> {
  const whens = checkedObject(value, 'whens')
  return Object.fromEntries(
    Object.entries(whens).map(([name, spec]) => {
      const fields = checkedObject(spec, `whens.${name}`)
      return [
        name,
        {
          what: checkedText(fields.what, `whens.${name}.what`),
          seenBy: checkedText(fields.seenBy, `whens.${name}.seenBy`),
        },
      ]
    })
  )
}

/** The situations a law holds in, at least one. */
function checkedWhenList(value: unknown, whens: LawBook['whens'], what: string): Law['when'] {
  const when = checkedList(value, what).map((one, i) => {
    const fields = checkedObject(one, `${what}[${i}]`)
    return {
      when: checkedSituationName(fields.when, whens, `${what}[${i}].when`),
      reason: checkedText(fields.reason, `${what}[${i}].reason`),
      check: checkedText(fields.check, `${what}[${i}].check`),
    }
  })
  return when.length > 0 ? when : throwBookProblem(what, 'names no situation: a law holds in at least one')
}

function checkedUnlessList(value: unknown, whens: LawBook['whens'], what: string): Law['unless'] {
  return checkedList(value, what).map((one, i) => {
    const fields = checkedObject(one, `${what}[${i}]`)
    const reason = fields.reason === undefined ? undefined : checkedText(fields.reason, `${what}[${i}].reason`)
    return { when: checkedSituationName(fields.when, whens, `${what}[${i}].when`), ...(reason ? { reason } : {}) }
  })
}

function checkedEnforced(value: unknown, what: string): Law['enforced'] {
  const enforced = checkedObject(value, what)
  const through = enforced.through === undefined ? undefined : checkedText(enforced.through, `${what}.through`)
  return { by: checkedOneOf(enforced.by, LAW_ENFORCERS, `${what}.by`), ...(through ? { through } : {}) }
}

/** The fields of a law its owner writes, in the order the form shows them, each named after `prefix`. */
function checkedDraft(law: Readonly<Record<string, unknown>>, whens: LawBook['whens'], prefix: string): LawDraft {
  const at = (field: string) => {
    return `${prefix}${field}`
  }
  return {
    law: checkedText(law.law, at('law')),
    when: checkedWhenList(law.when, whens, at('when')),
    unless: checkedUnlessList(law.unless, whens, at('unless')),
    severity: checkedOneOf(law.severity, LAW_SEVERITIES, at('severity')),
    consequence: checkedText(law.consequence, at('consequence')),
    enforced: checkedEnforced(law.enforced, at('enforced')),
  }
}

function checkedLaw(value: unknown, whens: LawBook['whens'], what: string): Law {
  const law = checkedObject(value, what)
  const number = Number.isInteger(law.number) && Number(law.number) > 0 ? Number(law.number) : undefined
  const repealed = law.repealed === undefined ? undefined : checkedObject(law.repealed, `${what}.repealed`)
  return {
    number: number ?? throwBookProblem(`${what}.number`, 'is not a whole number above zero'),
    ...checkedDraft(law, whens, `${what}.`),
    made: checkedDate(law.made, `${what}.made`),
    ...(repealed
      ? {
          repealed: {
            on: checkedDate(repealed.on, `${what}.repealed.on`),
            why: checkedText(repealed.why, `${what}.repealed.why`),
          },
        }
      : {}),
  }
}

/**
 * `value` as a law book: every field of the shape it has to have, every situation a law names described, and no
 * number given to two laws.
 *
 * @throws {Error} That names the first thing that is not so, by its place in the file.
 */
export function checkedLawBook(value: unknown): LawBook {
  try {
    return checkedBook(value)
  } catch (error) {
    if (error instanceof LawFieldProblem) {
      throw new TypeError(`${LAW_BOOK_FILE}: ${error.message}`, { cause: error })
    }
    throw toError(error)
  }
}

function checkedBook(value: unknown): LawBook {
  const book = checkedObject(value, 'the book')
  const whens = checkedSituations(book.whens)
  const laws = checkedList(book.laws, 'laws').map((law, i) => {
    return checkedLaw(law, whens, `laws[${i}]`)
  })
  const numbers = laws.map((law) => {
    return law.number
  })
  const twice = numbers.find((number, i) => {
    return numbers.indexOf(number) !== i
  })
  return twice === undefined ? { whens, laws } : throwBookProblem('laws', `gives the number ${twice} to two laws`)
}

/**
 * `value`, a law as the owner wrote it, checked by the rules of the book before it is put in: what is not the
 * owner's to write (its number, the day made, a repeal) is left out.
 *
 * @throws {Error} That names the first field that is missing or not as it has to be, as the form shows it.
 */
export function checkedLawDraft(value: unknown, whens: LawBook['whens']): LawDraft {
  return checkedDraft(checkedObject(value, 'law'), whens, '')
}

/**
 * The law book of the checkout `root`. A checkout with no file has no laws.
 *
 * @throws {Error} When the file cannot be read, is not JSON, or is not a law book (`checkedLawBook`).
 */
export function readLawBook(root: string): LawBook {
  const file = path.join(root, LAW_BOOK_FILE)
  if (!fs.existsSync(file)) {
    return { whens: {}, laws: [] }
  }
  const text = fs.readFileSync(file, 'utf8')
  let read: unknown
  try {
    read = JSON.parse(text)
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`${LAW_BOOK_FILE} is not JSON: ${error.message}`, { cause: error })
    }
    throw toError(error)
  }
  return checkedLawBook(read)
}

/**
 * The laws of the checkout `root` for a hook, which never fails its session: none when the file cannot be read. A
 * test of the gates reads the file too, and fails on it.
 */
export function readLawsOrNone(root: string): readonly Law[] {
  try {
    return readLawBook(root).laws
  } catch {
    return []
  }
}

/**
 * The law book as the text of its file.
 *
 * @throws {Error} When the book is no law book (`checkedLawBook`).
 */
export function lawBookJson(book: LawBook): string {
  return `${JSON.stringify(checkedLawBook(book), undefined, 2)}\n`
}
