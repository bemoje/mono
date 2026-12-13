/**
 * The text view, `.work/status.md`: short enough to print at every session's start. Its five
 * sections: what comes next; the laws proposed, doubted or broken (second, taken whole); what waits on the owner, then
 * what is deferred; the pieces of work (the open ones, and a count of those closed in the last week); what is blocked
 * and what was found. Each section has its share of MOST_CHARACTERS, so the text is cut inside sections and never
 * loses one, and a cut list says how many the site has.
 */
import type { PieceStatus } from './gatherStatus'
import type { RecordedOrder } from '../pieces/orderLines'
import type { StatusFacts } from './gatherStatus'
import type { WorkEvent } from '../events/workEvent'
import { openMatters } from '../events/openMatters'
import { questionAsReworded } from '../events/questions'
import { recordedOrder } from '../pieces/orderLines'

/** The longest a line may be (a law's line is never cut). */
const MOST_LINE = 200
/** A question that only waits for a yes or no (it has a pick and holds nothing up) is one short line. */
const SHORT_LINE = 110
/** The most items one list is ever given, whatever the room. */
const MOST_ITEMS = 40
/** The whole view never passes this: the hook that prints it at a session's start prints no more than about 8,000 of it. */
const MOST_CHARACTERS = 7500
/** The laws section is taken first and whole, up to this many characters of lines; past it a line says how many more the site has. */
const LAWS_ROOM = 2000
/** Deferred items shown: the nearest; the count of the rest is one line. */
const MOST_DEFERRED = 6
const SITE = 'the site: yarn work serve'

const shortenLine = (line: string, most = MOST_LINE) => {
  return line.length > most ? `${line.slice(0, most - 3)}...` : line
}
const moreLine = (n: number) => {
  return `- and ${n} more on ${SITE}`
}

/** One section: its heading, lines always shown, the items the budget cuts, lines always shown after them. */
type Section = {
  readonly heading: string
  readonly head: readonly string[]
  readonly items: readonly string[]
  readonly after: readonly string[]
  readonly none: string
  /** Its items are given room before the others, uncut, up to `LAWS_ROOM`: the laws. */
  readonly isTakenFirst?: true
}

/** The characters of lines as they are written, each line with its newline. */
const charactersOf = (lines: readonly string[]) => {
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
  const all = items.slice(0, MOST_ITEMS).map((item) => {
    return cutLines ? shortenLine(item) : item
  })
  if (items.length <= MOST_ITEMS && charactersOf(all) <= room) {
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

const questionName = (event: WorkEvent) => {
  return 'q' in event && event.q !== undefined ? `Q${event.q}` : event.id
}

/** How many lines of the order are tasks of a plan: left out of what comes next, as the site's Up next leaves them. */
function inPlansLine(order: RecordedOrder | undefined): string[] {
  const count = order ? order.lines.length - order.upNext.length : 0
  return count > 0
    ? [`- ${count} more of the order are tasks of a plan, done or not: with their piece on ${SITE}`]
    : []
}

/** One piece of work in one line. */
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
  return `- ${piece.handle}: ${piece.title}${facts.length > 0 ? ` (${facts.join('; ')})` : ''}`
}

/** A question holds something up when it says what; "nothing ..." (as the real questions often begin) says it holds nothing up. */
const holdsSomethingUp = (event: WorkEvent & { type: 'awaiting-owner' }) => {
  return Boolean(event.holdsUp) && !/^nothing\b/i.test(event.holdsUp!.trim())
}

/** A question's line. One that holds something up says so and keeps its options; one that only waits for a yes or no is short. */
function questionLine(event: WorkEvent & { type: 'awaiting-owner' }): string {
  const options = event.options.length
    ? ` [${(event.says?.length === event.options.length ? event.says : event.options).join(' / ')}]`
    : ''
  if (holdsSomethingUp(event)) {
    return `- ${questionName(event)}: ${event.question} (holds up: ${event.holdsUp})${event.pick ? ` (pick: ${event.pick})` : ''}${options}`
  }
  if (event.pick) {
    return shortenLine(`- ${questionName(event)}: ${event.question} (pick: ${event.pick})`, SHORT_LINE)
  }
  return `- ${questionName(event)}: ${event.question}${options}`
}

/** The deferred items nearest first: those that begin with a date, soonest first; then those that wait on the owner; then the rest. */
function deferredLines(events: readonly WorkEvent[]): string[] {
  const items = events.flatMap((event) => {
    return event.type === 'deferred' ? [event] : []
  })
  const rank = (until: string) => {
    return /^\d{4}-\d{2}-\d{2}/.test(until) ? 0 : /owner|his word|Q\d+/i.test(until) ? 1 : 2
  }
  const sorted = items
    .map((event, i) => {
      return { event, i }
    })
    .sort((a, b) => {
      return (
        rank(a.event.until) - rank(b.event.until) ||
        (rank(a.event.until) === 0 ? a.event.until.localeCompare(b.event.until) : 0) ||
        a.i - b.i
      )
    })
    .map(({ event }) => {
      return `- ${event.what} (until ${event.until})`
    })
  if (!sorted.length) {
    return []
  }
  return [
    '',
    'Deferred:',
    ...sorted.slice(0, MOST_DEFERRED).map((line) => {
      return shortenLine(line)
    }),
    ...(sorted.length > MOST_DEFERRED
      ? [`- and ${sorted.length - MOST_DEFERRED} more deferred, listed on ${SITE}`]
      : []),
  ]
}

/**
 * The text view of what was gathered. The laws are second, so the hook's own cut (it prints no more than about 8,000
 * characters of this) can only reach the sections after them, and they are taken first and whole. The rest of
 * MOST_CHARACTERS is shared: a section that needs less than an equal share gives the rest to the others.
 */
export function statusText(facts: StatusFacts): string {
  return fitSectionsToRoom(`# Work status (made ${facts.madeAt}; ${SITE})`, statusSections(facts))
}

/** The five sections, in the order they are written, each with all its items. */
function statusSections(facts: StatusFacts): Section[] {
  const open = openMatters(facts.events, facts.laws)
  const order = recordedOrder(facts.events, facts.pieces)
  const asked = open.flatMap((event) => {
    return event.type === 'awaiting-owner' ? [questionAsReworded(facts.events, event)] : []
  })
  const holding = [
    ...asked.filter(holdsSomethingUp),
    ...asked.filter((event) => {
      return !holdsSomethingUp(event)
    }),
  ]
  const laws = open.filter((event) => {
    return ['law-proposal', 'law-doubted', 'law-broken'].includes(event.type)
  })
  const blocked = open.filter((event) => {
    return event.type === 'blocked' || event.type === 'found'
  })
  const openPieces = facts.pieces.filter((one) => {
    return !one.piece.closed
  })
  const closedCount = facts.pieces.length - openPieces.length
  const pieceLines = [
    ...openPieces.map(pieceLine),
    ...(closedCount ? [`- ${closedCount} closed in the last week, listed on ${SITE}`] : []),
    ...(facts.openDispatchesWithNoPiece.length
      ? [`- ${facts.openDispatchesWithNoPiece.length} agent(s) with no piece of work may still be at work`]
      : []),
  ]
  const lawLines = laws.map((event) => {
    return event.type === 'law-proposal'
      ? `- ${questionName(event)}: ${event.change}${event.law ? ` of LAW-${event.law}` : ''}: ${event.text}`
      : event.type === 'law-doubted'
        ? `- LAW-${event.law} in doubt: ${event.missing}`
        : event.type === 'law-broken'
          ? `- LAW-${event.law} broken: ${event.what}; done: ${event.done}`
          : ''
  })
  return [
    {
      heading: '## What comes next',
      head: [],
      items: (order?.upNext ?? []).map((line) => {
        return `${order!.lines.indexOf(line) + 1}. ${line.text}`
      }),
      after: inPlansLine(order),
      none: order ? '(only tasks of a plan)' : '(no order set)',
    },
    {
      heading: '## Laws proposed, doubted or broken',
      head: [],
      items: lawLines,
      after: [],
      none: '(none)',
      isTakenFirst: true,
    },
    {
      heading: '## Waiting on the owner',
      head: [],
      items: holding.map(questionLine),
      after: deferredLines(open),
      none: '(nothing)',
    },
    { heading: '## Pieces of work', head: [], items: pieceLines, after: [], none: '(none open)' },
    {
      heading: '## Blocked, and found',
      head: [],
      items: blocked.map((event) => {
        return event.type === 'blocked'
          ? `- blocked${event.work ? ` (${event.work})` : ''}: on ${event.on}`
          : event.type === 'found'
            ? `- found: ${event.where}: ${event.what}`
            : ''
      }),
      after: [],
      none: '(none)',
    },
  ]
}

/** The text of `title` and `sections`, each section's items cut to its share of MOST_CHARACTERS. */
function fitSectionsToRoom(title: string, sections: readonly Section[]): string {
  // What no cut touches: the title, each heading with its fixed lines and blank lines, and room for the cut notice
  const fixed =
    charactersOf([title, '']) +
    150 +
    sections.reduce((sum, one) => {
      return sum + charactersOf([one.heading, '', ...one.head, ...one.after, ''])
    }, 0)
  let room = MOST_CHARACTERS - fixed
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
    const body = items.length ? items : one.none ? [one.none] : []
    return [one.heading, '', ...one.head, ...body, ...one.after, '']
  })
  const text = [title, '', ...written, ''].join('\n')
  if (text.length <= MOST_CHARACTERS) {
    return text
  }
  const cutAt = text.lastIndexOf('\n', MOST_CHARACTERS - 120)
  return `${text.slice(0, cutAt)}\n\n(cut here to stay short: the rest is on ${SITE})\n`
}

/** The room of each section: the smallest wants are met first, the larger share what is left equally. */
function sharesOfRoom(sections: readonly Section[], room: number): Map<Section, number> {
  const wants = new Map(
    sections.map((one) => {
      return [
        one,
        charactersOf(
          one.items.slice(0, MOST_ITEMS).map((item) => {
            return shortenLine(item)
          })
        ),
      ]
    })
  )
  const share = new Map<Section, number>()
  let left = Math.max(room, 0)
  const byWant = [...sections].sort((a, b) => {
    return wants.get(a)! - wants.get(b)!
  })
  byWant.forEach((one, i) => {
    const give = Math.min(wants.get(one)!, left / (byWant.length - i))
    share.set(one, give)
    left -= give
  })
  return share
}
