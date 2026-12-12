/**
 * What the owner does to the law book, on the site: makes a law, changes one, repeals one, describes a situation.
 * Each gives the book as it is after, checked, and changes nothing it was given. Only the owner makes, changes or
 * repeals a law.
 */
import type { Law } from './Law'
import type { LawBook } from './Law'
import type { WhenSpec } from './Law'
import { checkedLawBook } from './lawBookFile'

/** A law as the owner writes it: its number and the date it is made are given when it is added. */
export type LawDraft = Omit<Law, 'number' | 'made' | 'repealed'>

/**
 * The law of a number, standing.
 *
 * @throws {Error} When no law has the number, or the law is repealed: a repealed law is history, and stays as it is.
 */
function standingLaw(book: LawBook, number: number): Law {
  const law = book.laws.find((one) => {
    return one.number === number
  })
  if (!law) {
    throw new Error(`no law has the number ${number}`)
  }
  if (law.repealed) {
    throw new Error(`the law ${number} was repealed on ${law.repealed.on}: it stays as it is`)
  }
  return law
}

function withLaw(book: LawBook, law: Law): LawBook {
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
  const highest = Math.max(
    0,
    ...book.laws.map((law) => {
      return law.number
    })
  )
  return withLaw(book, { ...draft, number: highest + 1, made: today })
}

/** The book with a standing law said anew: its number and the date it was made stay. */
export function withChangedLaw(book: LawBook, number: number, draft: LawDraft): LawBook {
  const { made } = standingLaw(book, number)
  return withLaw(book, { ...draft, number, made })
}

/** The book with a standing law repealed: it stays in the book, so its number is never given to another. */
export function withRepealedLaw(book: LawBook, number: number, repealed: { on: string; why: string }): LawBook {
  return withLaw(book, { ...standingLaw(book, number), repealed })
}

/** The book with a situation described, or described anew. */
export function withSituation(book: LawBook, name: string, spec: WhenSpec): LawBook {
  if (!/^[A-Z][A-Z0-9_]*$/.test(name)) {
    throw new Error(`a situation is named in capitals with underscores (USING_A_LAW), not "${name}"`)
  }
  return checkedLawBook({ whens: { ...book.whens, [name]: spec }, laws: book.laws })
}
