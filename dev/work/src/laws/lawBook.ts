/**
 * The law book: what a law is, and which laws stand. The laws of a repository are a `LawBook`, given to the code that
 * shows, checks and reminds of them: no law is written in that code.
 */

/** A situation a law holds in. */
export type Situation = {
  /** What the situation covers. */
  readonly what: string
  /** What can see the moment: a hook, a command, or 'the reader'. */
  readonly seenBy: string
}

/** What a breach means: IRREVERSIBLE cannot be undone, COSTLY loses hours or money, UNTIDY is a mess to clean up. */
export type LawSeverity = 'IRREVERSIBLE' | 'COSTLY' | 'UNTIDY'

export type Law = {
  /** Never reused. Cited as LAW-<number>. */
  readonly number: number
  /** The rule, in one sentence. */
  readonly law: string
  /** The situations it holds in, each a key of the book's `whens`. At least one. */
  readonly when: readonly { readonly when: string; readonly reason: string; readonly check: string }[]
  /** The situations it does not hold in, though a `when` matches. */
  readonly unless: readonly { readonly when: string; readonly reason?: string }[]
  readonly severity: LawSeverity
  /** What a breach breaks and where to go to mend it. */
  readonly consequence: string
  /** How it is kept: the reader only, a reminder a hook or command prints, or a refusal. */
  readonly enforced: { readonly by: 'reader' | 'reminder' | 'refusal'; readonly through?: string }
  /** The date it was made, YYYY-MM-DD. */
  readonly made: string
  /** A repealed law stays in the book, so its number is never given to another. */
  readonly repealed?: { readonly on: string; readonly why: string }
}

/** A law as the owner writes it: its number and the date it is made are given when it is added. */
export type LawDraft = Omit<Law, 'number' | 'made' | 'repealed'>

/** The laws of a repository, and the situations they name. */
export type LawBook = {
  readonly laws: readonly Law[]
  readonly whens: Readonly<Record<string, Situation>>
}

/** The highest number of a law, repealed ones too; 0 when there is none. */
export function highestLawNumber(laws: readonly Law[]): number {
  return Math.max(
    0,
    ...laws.map((law) => {
      return law.number
    })
  )
}

/** The number a law made now gets: one more than the highest there is, repealed ones too. */
export function nextLawNumber(laws: readonly Law[]): number {
  return highestLawNumber(laws) + 1
}

/** The laws not repealed, by number. */
export function standingLaws(laws: readonly Law[]): Law[] {
  return laws
    .filter((law) => {
      return !law.repealed
    })
    .sort((a, b) => {
      return a.number - b.number
    })
}
