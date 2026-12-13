/**
 * The law book as rows of a table: each law, standing or repealed, and each law proposal still open as a row of its
 * own. The one in doubt (or broken) comes first. Pure: the same facts give the same rows.
 */
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteLaw } from '../../../src/server/siteFacts'
import type { Tone } from './look'
import { questionName } from './questionNames'
import { questionRowName } from './questionNames'

type LawGroup = 'needs' | 'standing' | 'proposed' | 'repealed'
export type LawProposal = SiteEventOf<'law-proposal'>

/** A pill of a row: what it says and how it is drawn. */
type LawPill = { readonly text: string; readonly tone: Tone; readonly isDot: boolean }

export type LawRow = {
  /** What the address goes by: `LAW-5`, or the proposal's `Q19`. */
  readonly name: string
  /** What the first column says, and `y` copies. */
  readonly label: string
  readonly group: LawGroup
  readonly severity: LawPill
  readonly text: string
  /** The question a proposal is, for its words under the law. */
  readonly from?: string
  /** What is open about the law, by what needs the owner most. */
  readonly open: readonly LawPill[]
  /** The day it was made: `12-01` this year, else the whole date; none for a proposal. */
  readonly made: string
  readonly isDim: boolean
  readonly law?: SiteLaw
  readonly proposal?: LawProposal
}

const MONTH_DAY_FROM = 5
const YEAR_LENGTH = 4

/** The proposals of the data, open or answered, by their names. */
export function proposalsOf(facts: SiteFacts): LawProposal[] {
  return facts.events.filter((event): event is LawProposal => {
    return event.type === 'law-proposal'
  })
}

/** The number a law made now gets: one more than the highest there is, repealed ones too. */
export function nextLawNumber(facts: SiteFacts): number {
  return (
    Math.max(
      0,
      ...facts.laws.map((law) => {
        return law.number
      })
    ) + 1
  )
}

/**
 * What a proposal is shown as: the law it changes or repeals, or, when it makes a law or names none of the book, the
 * number that law would get: the next, counted on over the open proposals of a new law before it.
 */
export function proposalLawLabel(event: LawProposal, facts: SiteFacts): string {
  if (!isOfNewLaw(event, facts)) {
    return `LAW-${event.law}`
  }
  const before = facts.open.proposals
    .filter((open) => {
      return isOfNewLaw(open, facts)
    })
    .findIndex((open) => {
      return open.id === event.id
    })
  return `LAW-${nextLawNumber(facts) + Math.max(0, before)}`
}

function isOfNewLaw(event: LawProposal, facts: SiteFacts): boolean {
  return (
    event.change === 'new' ||
    !facts.laws.some((law) => {
      return law.number === event.law
    })
  )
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

/** The day as the table writes it: without the year when it is this year's. */
function madeDayText(made: string, year: number): string {
  return made.startsWith(`${year}-`) ? made.slice(MONTH_DAY_FROM) : made
}

function lawRow(law: SiteLaw, year: number): LawRow {
  const open = openPills(law)
  const needsYou = law.open.some((event) => {
    return event.type !== 'law-proposal'
  })
  return {
    name: `LAW-${law.number}`,
    label: `LAW-${law.number}`,
    group: law.repealed ? 'repealed' : needsYou ? 'needs' : 'standing',
    severity: severityPill(law),
    text: law.law,
    open,
    made: madeDayText(law.made, year),
    isDim: Boolean(law.repealed),
    law,
  }
}

function proposalRow(event: LawProposal, facts: SiteFacts): LawRow {
  const words = { new: 'proposed', change: 'change proposed', repeal: 'repeal proposed' }[event.change]
  return {
    name: questionRowName(event),
    label: proposalLawLabel(event, facts),
    group: 'proposed',
    severity: { text: words, tone: 'attn', isDot: true },
    text: event.text,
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
export function lawRows(facts: SiteFacts): LawRow[] {
  const year = Number(facts.madeAt.slice(0, YEAR_LENGTH))
  const laws = facts.laws
    .map((law) => {
      return lawRow(law, year)
    })
    .sort((a, b) => {
      return (a.law?.number ?? 0) - (b.law?.number ?? 0)
    })
  const proposals = facts.open.proposals.map((event) => {
    return proposalRow(event, facts)
  })
  const inGroup = (group: LawGroup): LawRow[] => {
    return [...laws, ...proposals].filter((row) => {
      return row.group === group
    })
  }
  return [...inGroup('needs'), ...inGroup('standing'), ...inGroup('proposed'), ...inGroup('repealed')]
}
