/**
 * What Search or do (Ctrl K) offers, as plain items: the things of the site's data to go to, what the server found
 * in papers and in paths, and what can be done. Pure: the same data gives the same items, and none is made of the
 * query (that is `paletteRank`'s); only the title "Open a work called ..." is made of what was typed.
 */
import type { ActivityRow } from './activityRows'
import type { Place } from '../stores/placeState'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteFound } from '../../../src/server/siteFacts'
import type { SiteHit } from '../../../src/server/siteFacts'
import type { SiteWork } from '../../../src/server/siteFacts'
import { workLook } from './workLook'
import { workNameOf } from './workNames'
import { workOfHandle } from './workNames'
import { questionName } from './questionNames'
import { questionNumber } from './questionNames'
import { questionRowName } from './questionNames'
import { workAgentState } from './workLook'
import { subtaskProgress } from './workLook'

export type PaletteKind = 'work' | 'question' | 'law' | 'event' | 'paper' | 'file' | 'do'

/** What `Enter` does: go to a thing of a place, copy a path, or do one of the three things. */
export type PaletteAction =
  | { readonly to: Place; readonly name: string }
  | { readonly copy: string }
  | { readonly does: 'record' | 'open' | 'law' }

export type PaletteItem = {
  /** Unique among the items shown, and what the element's id is made of. */
  readonly id: string
  readonly kind: PaletteKind
  /** The first column: `w-14`, `Q20`, `LAW-4`, a commit's hash, `paper`, `file`, the key of a thing to do. */
  readonly label: string
  /** Before the text, not matched: where a paper's line is. */
  readonly lead: string
  readonly text: string
  /** After the text, quieter, matched but not marked. */
  readonly note: string
  /** What waits or works: it ranks before what is closed. */
  readonly isOpen: boolean
  /** The short name of its work, `w-14`, or none. */
  readonly work: string
  /** What a query may name it by exactly, small: `w-14`, `14`. */
  readonly names: readonly string[]
  readonly go: PaletteAction
}

function paletteItem(
  made: Partial<PaletteItem> & Pick<PaletteItem, 'id' | 'kind' | 'label' | 'text' | 'go'>
): PaletteItem {
  return { lead: '', note: '', isOpen: false, work: '', names: [], ...made }
}

function workItem(work: SiteWork, now: number): PaletteItem {
  const short = workNameOf(work)
  const look = workLook(work, workAgentState(work, now), subtaskProgress(work))
  return paletteItem({
    id: `work:${short}`,
    kind: 'work',
    label: short,
    text: work.title,
    note: look.pill,
    isOpen: !work.closed,
    work: short,
    names: [short, String(work.number), work.handle.toLowerCase()],
    go: { to: short, name: '' },
  })
}

/** The names of the open questions and law proposals, as the Inbox names them. */
function openQuestionNames(facts: SiteFacts): Set<string> {
  return new Set([
    ...facts.open.questions.map(({ asked }) => {
      return questionRowName(asked)
    }),
    ...facts.open.proposals.map(questionRowName),
  ])
}

/** The question of a line of Activity, and a law proposal too: it is asked as one. */
function questionItem(row: ActivityRow, open: ReadonlySet<string>): PaletteItem | undefined {
  const asked = row.events[0]
  const name = asked ? questionName(asked) : undefined
  const isAsked = row.kind === 'question' || (row.kind === 'law' && name !== undefined)
  if (!asked || !isAsked) {
    return undefined
  }
  const inboxName = questionRowName(asked)
  const isOpen = open.has(inboxName)
  return paletteItem({
    id: `question:${row.name}`,
    kind: 'question',
    label: row.lead ?? 'Q',
    text: row.kind === 'question' ? (row.note ?? row.text) : row.headline,
    note: isOpen ? row.pill : row.kind === 'question' ? row.text : 'answered',
    isOpen,
    work: row.workName,
    names: name ? [name.toLowerCase(), String(questionNumber(asked))] : [],
    go: isOpen ? { to: 'inbox', name: inboxName } : { to: 'activity', name: row.name },
  })
}

function eventItem(row: ActivityRow, open: ReadonlySet<string>): PaletteItem {
  return paletteItem({
    id: `event:${row.name}`,
    kind: 'event',
    label: row.lead ?? row.pill,
    text: row.text,
    note: row.note ?? '',
    isOpen: row.events.some((event) => {
      return open.has(event.id)
    }),
    work: row.workName,
    go: { to: 'activity', name: row.name },
  })
}

/** The ids of what is open and not a question: a thing put off, a block, a find, a doubt, a breach. */
function openEventIds(facts: SiteFacts): Set<string> {
  const { putOff, blocked, found, doubts, breaches } = facts.open
  return new Set(
    [...putOff, ...blocked, ...found, ...doubts, ...breaches].map((event) => {
      return event.id
    })
  )
}

function lawItems(facts: SiteFacts): PaletteItem[] {
  return facts.laws.map((law) => {
    const doubt = law.open.some((event) => {
      return event.type === 'law-doubted'
    })
    return paletteItem({
      id: `law:${law.number}`,
      kind: 'law',
      label: `LAW-${law.number}`,
      text: law.law,
      note: law.repealed ? 'repealed' : doubt ? 'in doubt' : law.severity.toLowerCase(),
      isOpen: !law.repealed,
      names: [`law-${law.number}`, String(law.number)],
      go: { to: 'laws', name: `LAW-${law.number}` },
    })
  })
}

/**
 * Everything of the site's data to go to, newest first within a kind: the works (this week's), the questions and
 * law proposals open or answered, the laws, and each other line of Activity. A question open goes to the Inbox,
 * one answered to its line in Activity.
 */
export function siteDataItems(facts: SiteFacts, rows: readonly ActivityRow[], now: number): PaletteItem[] {
  const open = openQuestionNames(facts)
  const openOthers = openEventIds(facts)
  const questions: PaletteItem[] = []
  const events: PaletteItem[] = []
  for (const row of rows) {
    const asked = questionItem(row, open)
    if (asked) {
      questions.push(asked)
    } else {
      events.push(eventItem(row, openOthers))
    }
  }
  return [
    ...facts.works.toReversed().map((work) => {
      return workItem(work, now)
    }),
    ...questions,
    ...lawItems(facts),
    ...events,
  ]
}

function fileNameOf(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/**
 * What the server found, in its order: a line of a paper goes to the paper in its work's page, a path to the page
 * of the work that changed it, or, when no work did, copies it. A hit of a work the data lacks is left out.
 */
export function serverHitItems(found: SiteFound, facts: SiteFacts): PaletteItem[] {
  return found.hits.flatMap((hit): PaletteItem[] => {
    const work = workOfHandle(facts, hit.work)
    if (hit.line) {
      return work ? [paperLineItem({ path: hit.path, line: hit.line }, work)] : []
    }
    const short = work ? workNameOf(work) : undefined
    return [
      paletteItem({
        id: `file:${hit.work ?? ''}:${hit.path}`,
        kind: 'file',
        label: 'file',
        text: hit.path,
        note: short ? `changed in ${short}` : 'of no work: Enter copies the path',
        work: short ?? '',
        go: short ? { to: short, name: '' } : { copy: hit.path },
      }),
    ]
  })
}

/** A line of a paper the server found the words in. */
type PaperLine = { readonly path: string; readonly line: NonNullable<SiteHit['line']> }

function paperLineItem(hit: PaperLine, work: SiteWork): PaletteItem {
  const short = workNameOf(work)
  return paletteItem({
    id: `paper:${hit.path}:${hit.line.n}`,
    kind: 'paper',
    label: 'paper',
    lead: `${short} / ${fileNameOf(hit.path)}: `,
    text: `"${hit.line.text.trim()}"`,
    note: `line ${hit.line.n}`,
    work: short,
    go: { to: short, name: hit.path },
  })
}

/**
 * The three things to do, whatever the query is: record on the work in view (or on none, off a work's page), open
 * a work called what was typed, make a law. `recordLabel` is what the record form says it is on: `w-14`, `none`, or
 * nothing when it cannot be done (the work is closed or the data lacks it). A page that is not live says so on each.
 */
export function doItems(how: {
  readonly recordLabel: string | undefined
  readonly typed: string
  readonly isConnectionLost: boolean
}): PaletteItem[] {
  const kinds = 'a decision, a note, put off, blocked, found'
  const note = how.isConnectionLost ? 'not live: it cannot be sent now' : ''
  const things: PaletteItem[] = [
    ...(how.recordLabel
      ? [
          paletteItem({
            id: 'do:record',
            kind: 'do',
            label: 'r',
            text:
              how.recordLabel === 'none'
                ? `Record an event, on no work: ${kinds}`
                : `Record on ${how.recordLabel}: ${kinds}`,
            go: { does: 'record' },
          }),
        ]
      : []),
    paletteItem({
      id: 'do:open',
      kind: 'do',
      label: 'n',
      text: how.typed ? `Open a work called "${how.typed}"` : 'Open a work',
      go: { does: 'open' },
    }),
    paletteItem({ id: 'do:law', kind: 'do', label: 'm', text: 'Make a law', go: { does: 'law' } }),
  ]
  return things.map((one) => {
    return { ...one, note }
  })
}
