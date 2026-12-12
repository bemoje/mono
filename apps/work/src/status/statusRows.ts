/**
 * The rows of the page (../page/statusPage.ts), from what ./statusGather.ts gathered (README, "The two views").
 *
 * - Now answers what the owner looks for nearly every time, in this order: what waits on him and holds something up;
 *   what is running; what waits on Claude (the pieces of work; what needs attention is told to Claude, never a row
 *   here, and is in its piece's own lines when it has one); what comes next; what is open with nothing running; what
 *   finished this week. A piece of work and a line of the order are the same kind of row.
 * - A text stands in one place: a row's title is the thing's own text, cut by the page while the row is closed and
 *   shown whole when it is open. Nothing here writes a second, shorter wording, and a row's lines never repeat it.
 * - A value says what it is (a commit, a file, a time), so the page can make it a link or a local time.
 * - What is long opens in a dialog: a block shows a handful of lines and then a button.
 */
import type { AttentionItem } from './statusAttention'
import type { EventOf } from './rows/rowValues'
import type { PieceStatus } from './statusGather'
import { SAID_BY_TEXT } from './rows/eventWords'
import type { StatusFacts } from './statusGather'
import type { StatusRow } from '../page/statusPage'
import { WHO_RECORDED } from './rows/rowValues'
import type { WorkEvent } from '../events/workEvents'
import type { WorkEventType } from '../events/workEvents'
import { byNewestNews } from './rows/rowValues'
import { eventKind } from './rows/eventWords'
import { eventText } from './rows/eventWords'
import { lawRows } from './rows/lawRows'
import { line } from './rows/rowValues'
import { openMatters } from '../events/workEvents'
import { pieceRow } from './rows/pieceRow'
import { questionsForNow } from './rows/waitingRows'
import { recordOf } from './rows/eventWords'
import { said } from './rows/rowValues'
import { text } from './rows/rowValues'
import { titled } from './rows/rowValues'
import { waitingRows } from './rows/waitingRows'
import { workOf } from './rows/rowValues'

/** What the timeline hides until asked for. */
const NOISE: ReadonlySet<WorkEventType> = new Set(['agent-dispatched', 'agent-joined', 'session-started'])

/** A row with no place in the order sorts after those that have one. */
const NOT_IN_ORDER = Number.MAX_SAFE_INTEGER

/** The design and the plan a text names: the first path of each that reads as one. */
function designAndPlan(words: string): { design?: string; plan?: string } {
  const files = words.match(/[\w./-]+\/[\w.-]+\.md\b/g) ?? []
  const design = files.find((file) => {
    return /spec|design/i.test(file)
  })
  const plan = files.find((file) => {
    return /plan/i.test(file) && file !== design
  })
  return { ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}

/** The latest order of the work that remains, with the event that set it. */
function latestOrder(events: readonly WorkEvent[]): { list: readonly string[]; set?: EventOf<'order-set'> } {
  const set = events.findLast((event) => {
    return event.type === 'order-set'
  })
  return set?.type === 'order-set' ? { list: set.list, set } : { list: [] }
}

/** The pieces a line of the order names, by their short name: `w-7`. */
function piecesNamedIn(words: string, pieces: readonly PieceStatus[]): PieceStatus[] {
  const numbers = new Set(
    [...words.matchAll(/\bw-(\d+)\b/gi)].map((match) => {
      return Number(match[1])
    })
  )
  return pieces.filter((one) => {
    return numbers.has(one.piece.number)
  })
}

/** A line of the order that names no piece, as a row of what comes next. */
function nextRow(item: string, place: number, set: EventOf<'order-set'>): StatusRow {
  const { design, plan } = designAndPlan(item)
  return {
    tab: 'now',
    id: `next-${place + 1}`,
    group: 'next',
    state: { word: 'not begun', tone: 'idle' },
    filter: 'open',
    ...titled(item),
    cells: {
      name: text(String(place + 1)),
      ...(design ? { design: [{ file: design, label: 'design' }] } : {}),
      ...(plan ? { plan: [{ file: plan, label: 'plan' }] } : {}),
    },
    newsAt: set.at,
    blocks: [],
    record: [line('Set', [{ time: set.at }, { dim: `by ${WHO_RECORDED[set.by]}` }])],
  }
}

type PlacedRow = { readonly place: number; readonly row: StatusRow }

const byPlaceInOrder = (a: PlacedRow, b: PlacedRow) => {
  return a.place - b.place || byNewestNews(a.row, b.row)
}

/**
 * The pieces of work and the order on Now: what is running, the longest quiet first; what waits on Claude; what
 * comes next; what is open with nothing running; what finished, the newest first. What needs attention with no piece
 * is no row: its reader is told it (the hook at a session's start).
 */
function workRowsForNow(facts: StatusFacts, attention: readonly AttentionItem[]): StatusRow[] {
  const { events, pieces } = facts
  const order = latestOrder(events)
  const pieceOfLine = order.list.map((item) => {
    return piecesNamedIn(item, pieces).find((one) => {
      return !one.piece.closed
    })?.piece.handle
  })
  const placed = pieces.map((status): PlacedRow => {
    const { handle, closed } = status.piece
    const at = pieceOfLine.indexOf(handle)
    const asked = attention.filter((item) => {
      return item.who !== 'owner' && item.work === handle && !closed
    })
    return {
      place: at === -1 ? NOT_IN_ORDER : at,
      row: pieceRow(status, { events, asked, order: at === -1 ? undefined : at }),
    }
  })
  const ofGroup = (group: string) => {
    return placed.filter((one) => {
      return one.row.group === group
    })
  }
  const rowsOf = (list: readonly PlacedRow[]) => {
    return list.map((one) => {
      return one.row
    })
  }
  const next = order.list.flatMap((item, place) => {
    // A line that names a piece is that piece's row: among what is open, or what is finished
    const namesAPiece = piecesNamedIn(item, pieces).length > 0
    return namesAPiece || !order.set ? [] : [nextRow(item, place, order.set)]
  })
  return [
    ...rowsOf(ofGroup('running')).sort((a, b) => {
      return byNewestNews(b, a)
    }),
    ...rowsOf(ofGroup('claude').sort(byPlaceInOrder)),
    ...next,
    ...rowsOf(ofGroup('idle').sort(byPlaceInOrder)),
    ...rowsOf(ofGroup('finished')).sort((a, b) => {
      return (b.endedAt ?? '').localeCompare(a.endedAt ?? '')
    }),
  ]
}

/** The decisions of the open pieces of work and of no piece, newest first. */
function decisionRows(facts: StatusFacts): StatusRow[] {
  const openHandles = new Set(
    facts.pieces.flatMap((one) => {
      return one.piece.closed ? [] : [one.piece.handle]
    })
  )
  return facts.events.toReversed().flatMap((event): StatusRow[] => {
    if (event.type !== 'decision' || (event.work !== undefined && !openHandles.has(event.work))) {
      return []
    }
    return [
      {
        tab: 'decisions',
        id: event.id,
        group: 'open',
        filter: 'open',
        ...titled(event.what),
        cells: { by: text(event.who === 'owner' ? 'you' : "Claude's call"), work: workOf(event.work) },
        newsAt: event.at,
        blocks: [[{ lines: said('Why', event.why) }]],
        record: recordOf(event, ['what', 'who', 'why']),
      },
    ]
  })
}

/** The timeline: every event, newest first. */
function timelineRows(events: readonly WorkEvent[]): StatusRow[] {
  return events.toReversed().map((event) => {
    return {
      tab: 'timeline',
      id: event.id,
      group: NOISE.has(event.type) ? 'noise' : 'event',
      filter: 'open',
      ...titled(eventText(event)),
      cells: { time: [{ time: event.at, as: 'clock' }], what: text(eventKind(event)), work: workOf(event.work) },
      newsAt: event.at,
      blocks: [],
      record: recordOf(event, SAID_BY_TEXT[event.type]),
    }
  })
}

/** The rows of every tab. */
export function statusRows(facts: StatusFacts, attention: readonly AttentionItem[]): StatusRow[] {
  const { events } = facts
  const open = new Set(
    openMatters(events, facts.laws).map((event) => {
      return event.id
    })
  )
  const waiting = waitingRows(events, open)
  return [
    ...waiting,
    ...questionsForNow(waiting, events),
    ...workRowsForNow(facts, attention),
    ...decisionRows(facts),
    ...lawRows(facts, open),
    ...timelineRows(events),
  ]
}
