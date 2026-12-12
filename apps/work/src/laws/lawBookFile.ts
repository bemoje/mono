import type { Law } from './Law'
import type { LawBook } from './Law'
import type { LawSeverity } from './Law'
import type { WhenSpec } from './Law'
/**
 * The law book of a repository as a file, `.claude/laws.json`: committed, so the laws have a history and go where
 * the repository goes. The code reads it; the site changes it (../server), and with it the section of CLAUDE.md that
 * shows it. Nothing but JSON's own shape is checked by a compiler, so what is read is checked here.
 */
import fs from 'node:fs'
import path from 'node:path'

/** The file, from the root of the checkout. */
export const LAW_BOOK_FILE = '.claude/laws.json'

export const LAW_SEVERITIES: readonly LawSeverity[] = ['IRREVERSIBLE', 'COSTLY', 'UNTIDY']
export const LAW_KEEPERS: readonly Law['enforced']['by'][] = ['reader', 'reminder', 'refusal']

const DATE = /^\d{4}-\d{2}-\d{2}$/

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Throws that `what` of the law book is not as it has to be. */
function refuse(what: string, problem: string): never {
  throw new Error(`${LAW_BOOK_FILE}: ${what} ${problem}`)
}

function text(value: unknown, what: string): string {
  return typeof value === 'string' && value.trim() ? value : refuse(what, 'is not a text')
}

function date(value: unknown, what: string): string {
  return typeof value === 'string' && DATE.test(value) ? value : refuse(what, 'is not a date, YYYY-MM-DD')
}

function oneOf<Word extends string>(value: unknown, words: readonly Word[], what: string): Word {
  const word = words.find((one) => {
    return one === value
  })
  return word ?? refuse(what, `is ${JSON.stringify(value)}, not one of ${words.join(', ')}`)
}

function list(value: unknown, what: string): unknown[] {
  return Array.isArray(value) ? value : refuse(what, 'is not a list')
}

function object(value: unknown, what: string): Record<string, unknown> {
  return isObject(value) ? value : refuse(what, 'is not an object')
}

/** A situation's name, which the book has to describe. */
function whenName(value: unknown, whens: LawBook['whens'], what: string): string {
  const name = text(value, what)
  return Object.hasOwn(whens, name) ? name : refuse(what, `is "${name}", which is no situation of the book`)
}

function checkedWhens(value: unknown): Record<string, WhenSpec> {
  const whens = object(value, 'whens')
  return Object.fromEntries(
    Object.entries(whens).map(([name, spec]) => {
      const fields = object(spec, `whens.${name}`)
      return [
        name,
        { what: text(fields.what, `whens.${name}.what`), seenBy: text(fields.seenBy, `whens.${name}.seenBy`) },
      ]
    })
  )
}

function checkedLaw(value: unknown, whens: LawBook['whens'], what: string): Law {
  const law = object(value, what)
  const number = Number.isInteger(law.number) && Number(law.number) > 0 ? Number(law.number) : undefined
  const enforced = object(law.enforced, `${what}.enforced`)
  const through = enforced.through === undefined ? undefined : text(enforced.through, `${what}.enforced.through`)
  const when = list(law.when, `${what}.when`).map((one, i) => {
    const fields = object(one, `${what}.when[${i}]`)
    return {
      when: whenName(fields.when, whens, `${what}.when[${i}].when`),
      reason: text(fields.reason, `${what}.when[${i}].reason`),
      check: text(fields.check, `${what}.when[${i}].check`),
    }
  })
  const unless = list(law.unless, `${what}.unless`).map((one, i) => {
    const fields = object(one, `${what}.unless[${i}]`)
    const reason = fields.reason === undefined ? undefined : text(fields.reason, `${what}.unless[${i}].reason`)
    return { when: whenName(fields.when, whens, `${what}.unless[${i}].when`), ...(reason ? { reason } : {}) }
  })
  const repealed = law.repealed === undefined ? undefined : object(law.repealed, `${what}.repealed`)
  return {
    number: number ?? refuse(`${what}.number`, 'is not a whole number above zero'),
    law: text(law.law, `${what}.law`),
    when: when.length > 0 ? when : refuse(`${what}.when`, 'names no situation: a law holds in at least one'),
    unless,
    severity: oneOf(law.severity, LAW_SEVERITIES, `${what}.severity`),
    consequence: text(law.consequence, `${what}.consequence`),
    enforced: { by: oneOf(enforced.by, LAW_KEEPERS, `${what}.enforced.by`), ...(through ? { through } : {}) },
    made: date(law.made, `${what}.made`),
    ...(repealed
      ? {
          repealed: {
            on: date(repealed.on, `${what}.repealed.on`),
            why: text(repealed.why, `${what}.repealed.why`),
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
  const book = object(value, 'the book')
  const whens = checkedWhens(book.whens)
  const laws = list(book.laws, 'laws').map((law, i) => {
    return checkedLaw(law, whens, `laws[${i}]`)
  })
  const numbers = laws.map((law) => {
    return law.number
  })
  const twice = numbers.find((number, i) => {
    return numbers.indexOf(number) !== i
  })
  return twice === undefined ? { whens, laws } : refuse('laws', `gives the number ${twice} to two laws`)
}

/**
 * The law book of the checkout `root`. A checkout with no file has no laws.
 *
 * @throws {Error} When the file is not JSON, or not a law book (`checkedLawBook`).
 */
export function readLawBook(root: string): LawBook {
  const file = path.join(root, LAW_BOOK_FILE)
  if (!fs.existsSync(file)) {
    return { whens: {}, laws: [] }
  }
  let read: unknown
  try {
    read = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`${LAW_BOOK_FILE} is not JSON: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error,
    })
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

/** The law book as the text of its file. */
export function lawBookText(book: LawBook): string {
  return `${JSON.stringify(checkedLawBook(book), undefined, 2)}\n`
}
