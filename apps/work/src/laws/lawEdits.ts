/**
 * What the owner does to the law book, on the site: makes a law, changes one, repeals one, describes a situation.
 * Each gives the book as it is after, checked, and changes nothing it was given. Only the owner makes, changes or
 * repeals a law.
 */
import type { Law } from './lawBook'
import type { LawBook } from './lawBook'
import type { LawDraft } from './lawBook'
import type { Situation } from './lawBook'
import { checkedLawBook } from './lawBookFile'
import { highestLawNumber } from './lawBook'

/** A situation's name: capitals, digits and underscores, a capital first (`USING_A_LAW`). */
const SITUATION_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/

/** A change refused because the law is repealed: a repealed law is history, and stays as it is. */
export class RepealedLawError extends Error {
  constructor(
    readonly number: number,
    readonly repealed: NonNullable<Law['repealed']>
  ) {
    super(`the law ${number} was repealed on ${repealed.on}: it stays as it is`)
  }
}

/**
 * The law of a number, standing.
 *
 * @throws {Error} When no law has the number.
 * @throws {RepealedLawError} When the law is repealed.
 */
export function requireStandingLaw(book: LawBook, number: number): Law {
  const law = book.laws.find((one) => {
    return one.number === number
  })
  if (!law) {
    throw new Error(`no law has the number ${number}`)
  }
  if (law.repealed) {
    throw new RepealedLawError(number, law.repealed)
  }
  return law
}

function withLawReplaced(book: LawBook, law: Law): LawBook {
  const others = book.laws.filter((one) => {
    return one.number !== law.number
  })
  const laws = [...others, law].sort((a, b) => {
    return a.number - b.number
  })
  return checkedLawBook({ whens: book.whens, laws })
}

/** The book with a new law: its number one more than the highest there is, repealed ones too, made on `today`. */
export function withNewLaw(book: LawBook, draft: LawDraft, today: string): LawBook {
  return withLawReplaced(book, { ...draft, number: highestLawNumber(book.laws) + 1, made: today })
}

/** The book with a standing law said anew: its number and the date it was made stay. */
export function withChangedLaw(book: LawBook, number: number, draft: LawDraft): LawBook {
  const { made } = requireStandingLaw(book, number)
  return withLawReplaced(book, { ...draft, number, made })
}

/** The book with a standing law repealed: it stays in the book, so its number is never given to another. */
export function withRepealedLaw(book: LawBook, number: number, repealed: { on: string; why: string }): LawBook {
  return withLawReplaced(book, { ...requireStandingLaw(book, number), repealed })
}

/** The book with a situation described, or described anew. */
export function withSituation(book: LawBook, name: string, situation: Situation): LawBook {
  if (!SITUATION_NAME_PATTERN.test(name)) {
    throw new Error(`a situation is named in capitals with underscores (USING_A_LAW), not "${name}"`)
  }
  return checkedLawBook({ whens: { ...book.whens, [name]: situation }, laws: book.laws })
}
