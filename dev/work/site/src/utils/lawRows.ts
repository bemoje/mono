import type { SiteEventOf } from '../../../src/server/siteTypes'
import type { SiteLaw } from '../../../src/server/siteTypes'
import type { SiteLaws } from '../../../src/server/siteTypes'
import type { Tone } from './look'
import { nextLawNumber } from '../../../src/laws/lawBook'
import { dayText } from './times'
import { questionName } from '../../../src/events/questions'
import { questionRowName } from './questionNames'
import { wordsOfHtml } from './paperHtml'

type LawGroup = 'needs' | 'standing' | 'proposed' | 'repealed'
export type LawProposal = SiteEventOf<'law-proposal'>

// A pill of a row: what it says and how it is drawn.
type LawPill = { readonly text: string; readonly tone: Tone; readonly isDot: boolean }

export type LawRow = {
  /** What the address goes by: `LAW-5`, or the proposal's Q19. */
  readonly name: string
  /** What the first column says, and the copy key copies. */
  readonly label: string
  readonly group: LawGroup
  readonly severity: LawPill
  readonly text: string
  /** The question a proposal is, for its words under the law. */
  readonly from?: string
  /** What is open about the law, by what needs the owner most. */
  readonly open: readonly LawPill[]
  /** The day it was made: `1 Dec`, with the year when it is not this one; none for a proposal. */
  readonly made: string
  readonly isDim: boolean
  readonly law?: SiteLaw
  readonly proposal?: LawProposal
}

/**
 * The law a proposal's form writes: the one it changes or repeals, or, when it makes a law or names none of the book,
 * the next number, as the make form says: a number is given only when a law is made.
 */
export function proposalLawLabel(event: LawProposal, book: SiteLaws): string {
  return `LAW-${isOfNewLaw(event, book) ? nextLawNumber(book.laws) : event.law}`
}

function isOfNewLaw(event: LawProposal, book: SiteLaws): boolean {
  return (
    event.change === 'new' ||
    !book.laws.some((law) => {
      return law.number === event.law
    })
  )
}

/** The HTML the server made of a text of the book; none for a text that is not of it. */
export function htmlOfText(book: SiteLaws, text: string): string | undefined {
  return Object.hasOwn(book.html, text) ? book.html[text] : undefined
}

// With no mark of its Markdown: a row draws words
function wordsOfText(book: SiteLaws, text: string): string {
  const html = htmlOfText(book, text)
  return html === undefined ? text : wordsOfHtml(html)
}

/** Whether a law stands: it is there, and not repealed. */
export function isLawStanding(law: SiteLaw | undefined): law is SiteLaw {
  return Boolean(law && !law.repealed)
}

/** The doubts open about a law. */
export function doubtsOf(law: SiteLaw | undefined): SiteEventOf<'law-doubted'>[] {
  return (law?.open ?? []).filter((event): event is SiteEventOf<'law-doubted'> => {
    return event.type === 'law-doubted'
  })
}

function severityPill(law: SiteLaw): LawPill {
  return { text: law.severity.toLowerCase(), tone: law.severity === 'IRREVERSIBLE' ? 'err' : 'idle', isDot: false }
}

function openPills(law: SiteLaw): LawPill[] {
  const kinds = [
    { type: 'law-broken', text: 'broken', tone: 'err' },
    { type: 'law-doubted', text: 'in doubt', tone: 'doubt' },
    { type: 'law-proposal', text: 'proposed', tone: 'attn' },
  ] as const
  return kinds.flatMap((kind) => {
    return law.open.some((event) => {
      return event.type === kind.type
    })
      ? [{ text: kind.text, tone: kind.tone, isDot: true }]
      : []
  })
}

function lawRow(law: SiteLaw, book: SiteLaws): LawRow {
  const open = openPills(law)
  const needsYou = law.open.some((event) => {
    return event.type !== 'law-proposal'
  })
  return {
    name: `LAW-${law.number}`,
    label: `LAW-${law.number}`,
    group: law.repealed ? 'repealed' : needsYou ? 'needs' : 'standing',
    severity: severityPill(law),
    text: wordsOfText(book, law.law),
    open,
    made: dayText(Date.parse(book.madeAt), law.made),
    isDim: Boolean(law.repealed),
    law,
  }
}

// What the first column says of a proposal of a new law: it has no number until
// it is made.
const NEW_LAW_LABEL = 'new'

function proposalRow(event: LawProposal, book: SiteLaws): LawRow {
  const words = { new: 'proposed', change: 'change proposed', repeal: 'repeal proposed' }[event.change]
  return {
    name: questionRowName(event),
    label: isOfNewLaw(event, book) ? NEW_LAW_LABEL : proposalLawLabel(event, book),
    group: 'proposed',
    severity: { text: words, tone: 'attn', isDot: true },
    text: wordsOfText(book, event.text),
    from: fromWords(event),
    open: [{ text: 'yours', tone: 'attn', isDot: false }],
    made: '',
    isDim: false,
    proposal: event,
  }
}

function fromWords(event: LawProposal): string {
  const name = questionName(event)
  return name === undefined ? '' : `from ${name}`
}

/** The rows of the book: laws needing the owner, standing laws, open proposals, then repealed laws. */
export function lawRows(book: SiteLaws): LawRow[] {
  const laws = book.laws
    .map((law) => {
      return lawRow(law, book)
    })
    .sort((a, b) => {
      return (a.law?.number ?? 0) - (b.law?.number ?? 0)
    })
  const proposals = book.proposals
    .filter((event) => {
      return event.isOpen
    })
    .map((event) => {
      return proposalRow(event, book)
    })
  const inGroup = (group: LawGroup): LawRow[] => {
    return [...laws, ...proposals].filter((row) => {
      return row.group === group
    })
  }
  return [...inGroup('needs'), ...inGroup('standing'), ...inGroup('proposed'), ...inGroup('repealed')]
}
