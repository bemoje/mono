/**
 * The status text, `.work/status.md`: short enough to print at every session's start. Its five sections: what comes
 * next; the laws proposed, doubted or broken (second, taken whole); what waits on the owner, then what is deferred;
 * the pieces of work (the open ones, and a count of those closed in the last week); what is blocked and what was
 * found. Each section has its share of `MAX_STATUS_CHARACTERS`, so the text is cut inside sections and never loses
 * one, and a cut list says how many the site has.
 */
import type { PieceStatus } from './gatherStatus'
import type { RecordedOrder } from '../pieces/orderLines'
import type { StatusFacts } from './gatherStatus'
import type { WorkEvent } from '../events/workEvent'
import { openMatters } from '../events/openMatters'
import { owedNext } from '../pieces/pieceStage'
import { questionAsReworded } from '../events/questions'
import { questionName } from '../events/questions'
import { recordedOrder } from '../pieces/orderLines'
import { shortenedText } from '../shortenedText'

/** The longest a line may be (a law's line is never cut). */
const MAX_LINE_LENGTH = 200
/** A question that only waits for a yes or no (it has a pick and holds nothing up) is one short line. */
const SHORT_LINE_LENGTH = 110
/** The most items one list is ever given, whatever the room. */
const MAX_ITEMS_PER_LIST = 40
/** The whole text never passes this, so the session-start hook prints it whole (../hooks/sessionStart.ts). */
const MAX_STATUS_CHARACTERS = 7500
/** The laws section is taken first and whole, up to this many characters of lines; past it a line says how many more the site has. */
const LAWS_ROOM = 2000
/** Deferred items shown: the nearest; the count of the rest is one line. */
const MAX_DEFERRED_SHOWN = 6
/** Room kept for the notice of a text cut at its end. */
const CUT_NOTICE_RESERVE = 150
/** How far before `MAX_STATUS_CHARACTERS` a text too long is cut, for its notice. */
const CUT_NOTICE_MARGIN = 120
const SITE = 'the site: yarn work serve'

type Asked = Extract<WorkEvent, { readonly type: 'awaiting-owner' }>

/** One section: its heading, the items the budget cuts, lines always shown after them, and what it says of none. */
type Section = {
  readonly heading: string
  readonly items: readonly string[]
  readonly after: readonly string[]
  readonly none: string
  /** Its items are given room before the others, uncut, up to `LAWS_ROOM`: the laws. */
  readonly isTakenFirst?: true
}

/**
 * The status text of what was gathered. The laws are second, so the session-start hook's own cut can only reach the
 * sections after them, and they are taken first and whole. The rest of `MAX_STATUS_CHARACTERS` is shared: a section
 * that needs less than an equal share gives the rest to the others.
 */
export function statusText(facts: StatusFacts): string {
  return fitSectionsToRoom(`# Work status (made ${facts.madeAt}; ${SITE})`, statusSections(facts))
}

/** The five sections, in the order they are written, each with all its items. */
function statusSections(facts: StatusFacts): Section[] {
  const open = openMatters(facts.events, facts.laws)
  return [
    nextSection(facts),
    lawsSection(open),
    waitingSection(facts, open),
    piecesSection(facts),
    blockedSection(open),
  ]
}

function nextSection(facts: StatusFacts): Section {
  const order = recordedOrder(facts.events, facts.pieces)
  return {
    heading: '## What comes next',
    items: upNextLines(order),
    after: inPlansLines(order),
    none: order ? '(only tasks of a plan)' : '(no order set)',
  }
}

/** The lines of the order that are Up next, each with its place in the order. */
function upNextLines(order: RecordedOrder | undefined): string[] {
  if (!order) {
    return []
  }
  return order.upNext.map((line) => {
    return `${order.lines.indexOf(line) + 1}. ${line.text}`
  })
}

/** How many lines of the order are tasks of a plan: left out of what comes next, as the site's Up next leaves them. */
function inPlansLines(order: RecordedOrder | undefined): string[] {
  const count = order ? order.lines.length - order.upNext.length : 0
  return count > 0
    ? [`- ${count} more of the order are tasks of a plan, done or not: with their piece on ${SITE}`]
    : []
}

function lawsSection(open: readonly WorkEvent[]): Section {
  return {
    heading: '## Laws proposed, doubted or broken',
    items: linesOf(open, lawLine),
    after: [],
    none: '(none)',
    isTakenFirst: true,
  }
}

/** The lines `lineOf` gives of `events`, those it gives none of left out. */
function linesOf(events: readonly WorkEvent[], lineOf: (event: WorkEvent) => string | undefined): string[] {
  return events.flatMap((event) => {
    const line = lineOf(event)
    return line === undefined ? [] : [line]
  })
}

/** The line of a law proposed, doubted or broken; none of another event. */
function lawLine(event: WorkEvent): string | undefined {
  switch (event.type) {
    case 'law-proposal': {
      const ofLaw = event.law ? ` of LAW-${event.law}` : ''
      return `- ${questionName(event) ?? event.id}: ${event.change}${ofLaw}: ${event.text}`
    }
    case 'law-doubted': {
      return `- LAW-${event.law} in doubt: ${event.missing}`
    }
    case 'law-broken': {
      return `- LAW-${event.law} broken: ${event.what}; done: ${event.done}`
    }
    default: {
      return undefined
    }
  }
}

function waitingSection(facts: StatusFacts, open: readonly WorkEvent[]): Section {
  const asked = open.flatMap((event) => {
    return event.type === 'awaiting-owner' ? [questionAsReworded(facts.events, event)] : []
  })
  const questionsInOrder = [
    ...asked.filter(holdsSomethingUp),
    ...asked.filter((event) => {
      return !holdsSomethingUp(event)
    }),
  ]
  return {
    heading: '## Waiting on the owner',
    items: questionsInOrder.map(questionLine),
    after: deferredLines(open),
    none: '(nothing)',
  }
}

/** A question holds something up when it says what; "nothing ..." (as the real questions often begin) says it holds nothing up. */
function holdsSomethingUp(event: Asked): boolean {
  const { holdsUp } = event
  return holdsUp ? !/^nothing\b/i.test(holdsUp.trim()) : false
}

/** A question's line. One that holds something up says so and keeps its options; one that only waits for a yes or no is short. */
function questionLine(event: Asked): string {
  const name = questionName(event) ?? event.id
  const options = event.options.length
    ? ` [${(event.says?.length === event.options.length ? event.says : event.options).join(' / ')}]`
    : ''
  if (holdsSomethingUp(event)) {
    return `- ${name}: ${event.question} (holds up: ${event.holdsUp})${event.pick ? ` (pick: ${event.pick})` : ''}${options}`
  }
  if (event.pick) {
    return shortenedText(`- ${name}: ${event.question} (pick: ${event.pick})`, SHORT_LINE_LENGTH)
  }
  return `- ${name}: ${event.question}${options}`
}

/** The deferred items, the nearest first: at most `MAX_DEFERRED_SHOWN`, then how many more there are. */
function deferredLines(events: readonly WorkEvent[]): string[] {
  const sorted = nearestDeferredFirst(events)
  if (sorted.length === 0) {
    return []
  }
  const more = sorted.length - MAX_DEFERRED_SHOWN
  return [
    '',
    'Deferred:',
    ...sorted.slice(0, MAX_DEFERRED_SHOWN).map((event) => {
      return shortenedText(`- ${event.what} (until ${event.until})`, MAX_LINE_LENGTH)
    }),
    ...(more > 0 ? [`- and ${more} more deferred, listed on ${SITE}`] : []),
  ]
}

/** The deferred items: those whose `until` begins with a date, soonest first; then those that wait on the owner; then the rest. */
function nearestDeferredFirst(events: readonly WorkEvent[]): Extract<WorkEvent, { readonly type: 'deferred' }>[] {
  return events
    .flatMap((event) => {
      return event.type === 'deferred' ? [event] : []
    })
    .sort((a, b) => {
      const isBothDates = urgencyOfUntil(a.until) === 0 && urgencyOfUntil(b.until) === 0
      return (
        urgencyOfUntil(a.until) - urgencyOfUntil(b.until) || (isBothDates ? a.until.localeCompare(b.until) : 0)
      )
    })
}

/** How soon an `until` comes: 0 for a date, 1 for the owner's word, 2 for anything else. */
function urgencyOfUntil(until: string): number {
  if (/^\d{4}-\d{2}-\d{2}/.test(until)) {
    return 0
  }
  return /owner|his word|Q\d+/i.test(until) ? 1 : 2
}

function piecesSection(facts: StatusFacts): Section {
  const openPieces = facts.pieces.filter((one) => {
    return !one.piece.closed
  })
  const closedCount = facts.pieces.length - openPieces.length
  const agentsWithNoPiece = facts.openDispatchesWithNoPiece.length
  return {
    heading: '## Pieces of work',
    items: [
      ...openPieces.map(pieceLine),
      ...(closedCount ? [`- ${closedCount} closed in the last week, listed on ${SITE}`] : []),
      ...(agentsWithNoPiece ? [`- ${agentsWithNoPiece} agent(s) with no piece of work may still be at work`] : []),
    ],
    after: [],
    none: '(none open)',
  }
}

/** One open piece of work in one line, with what it owes next. */
function pieceLine(status: PieceStatus): string {
  const { piece } = status
  const agents = status.agents.map((agent) => {
    return `${agent.role} ${agent.reported ? 'reported' : 'at work'}`
  })
  const done = status.tasks.filter((task) => {
    return task.state === 'done'
  }).length
  const facts = [
    ...(agents.length > 0 ? [`agents: ${agents.join(', ')}`] : []),
    ...(status.tasks.length > 0 ? [`tasks ${done} of ${status.tasks.length} done`] : []),
    ...(status.commits.length > 0 ? [`commits ${status.commits.length}`] : []),
  ]
  const said = facts.length > 0 ? ` (${facts.join('; ')})` : ''
  return `- ${piece.handle}: ${piece.title}${said}. Next: ${owedNext(status.stage, piece.handle)}`
}

function blockedSection(open: readonly WorkEvent[]): Section {
  return { heading: '## Blocked, and found', items: linesOf(open, blockedLine), after: [], none: '(none)' }
}

/** The line of a thing blocked or found; none of another event. */
function blockedLine(event: WorkEvent): string | undefined {
  switch (event.type) {
    case 'blocked': {
      return `- blocked${event.work ? ` (${event.work})` : ''}: on ${event.on}`
    }
    case 'found': {
      return `- found: ${event.where}: ${event.what}`
    }
    default: {
      return undefined
    }
  }
}

/** The text of `title` and `sections`, each section's items cut to its share of `MAX_STATUS_CHARACTERS`. */
function fitSectionsToRoom(title: string, sections: readonly Section[]): string {
  // What no cut touches: the title, each heading with its fixed lines and blank lines, and room for the cut notice
  const fixed =
    charactersOf([title, '']) +
    CUT_NOTICE_RESERVE +
    sections.reduce((sum, one) => {
      return sum + charactersOf([one.heading, '', ...one.after, ''])
    }, 0)
  let room = MAX_STATUS_CHARACTERS - fixed
  const shownFirst = new Map<Section, string[]>()
  for (const one of sections) {
    if (one.isTakenFirst) {
      const shown = linesThatFit(one.items, Math.min(LAWS_ROOM, Math.max(room, 0)), { cutLines: false })
      shownFirst.set(one, shown)
      room -= charactersOf(shown.length ? shown : [one.none])
    }
  }
  const share = sharesOfRoom(
    sections.filter((one) => {
      return !one.isTakenFirst
    }),
    room
  )
  const written = sections.flatMap((one) => {
    const items = shownFirst.get(one) ?? linesThatFit(one.items, share.get(one) ?? 0)
    const body = items.length ? items : [one.none]
    return [one.heading, '', ...body, ...one.after, '']
  })
  const text = [title, '', ...written, ''].join('\n')
  if (text.length <= MAX_STATUS_CHARACTERS) {
    return text
  }
  const cutAt = text.lastIndexOf('\n', MAX_STATUS_CHARACTERS - CUT_NOTICE_MARGIN)
  return `${text.slice(0, cutAt)}\n\n(cut here to stay short: the rest is on ${SITE})\n`
}

/** The characters of lines as they are written, each line with its newline. */
function charactersOf(lines: readonly string[]): number {
  return lines.reduce((sum, line) => {
    return sum + line.length + 1
  }, 0)
}

/** The items that fit in `room`, each cut to a line, at least the first two, then a line saying what was left out. */
function linesThatFit(
  items: readonly string[],
  room: number,
  how: { readonly cutLines?: boolean } = {}
): string[] {
  const { cutLines = true } = how
  const all = items.slice(0, MAX_ITEMS_PER_LIST).map((item) => {
    return cutLines ? shortenedText(item, MAX_LINE_LENGTH) : item
  })
  if (items.length <= MAX_ITEMS_PER_LIST && charactersOf(all) <= room) {
    return all
  }
  const shown: string[] = []
  let used = 0
  for (const item of all) {
    const reserve = moreLine(items.length - shown.length - 1).length + 1
    if (shown.length >= 2 && used + item.length + 1 + reserve > room) {
      break
    }
    shown.push(item)
    used += item.length + 1
  }
  const left = items.length - shown.length
  return left > 0 ? [...shown, moreLine(left)] : shown
}

function moreLine(n: number): string {
  return `- and ${n} more on ${SITE}`
}

/** The room of each section: the smallest wants are met first, the larger share what is left equally. */
function sharesOfRoom(sections: readonly Section[], room: number): Map<Section, number> {
  const byWant = sections
    .map((section) => {
      const lines = section.items.slice(0, MAX_ITEMS_PER_LIST).map((item) => {
        return shortenedText(item, MAX_LINE_LENGTH)
      })
      return { section, want: charactersOf(lines) }
    })
    .sort((a, b) => {
      return a.want - b.want
    })
  const share = new Map<Section, number>()
  let left = Math.max(room, 0)
  byWant.forEach(({ section, want }, i) => {
    const give = Math.min(want, left / (byWant.length - i))
    share.set(section, give)
    left -= give
  })
  return share
}
