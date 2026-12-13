/** The rows of "Waiting on you": each question to the owner, proposed law and thing put off, and those of them Now shows. */
import type { EventOf } from './rowValues'
import { FEW } from './rowValues'
import type { State } from './rowValues'
import type { StatusLine } from '../../page/statusPage'
import type { StatusOption } from '../../page/statusPage'
import type { StatusRow } from '../../page/statusPage'
import { WHO_RECORDED } from './rowValues'
import type { WorkEvent } from '../../events/workEvents'
import { byNewestNews } from './rowValues'
import { lawChange } from './eventWords'
import { line } from './rowValues'
import { newest } from './rowValues'
import { questionAsNow } from '../../events/workEvents'
import { recordOf } from './eventWords'
import { said } from './rowValues'
import { text } from './rowValues'
import { titled } from './rowValues'
import { workOf } from './rowValues'

type Matter = EventOf<'awaiting-owner'> | EventOf<'law-proposal'> | EventOf<'deferred'>

/** What every row of "Waiting on you" has, from the thing to settle and the event that settled it. */
type MatterBase = {
  readonly row: Pick<StatusRow, 'tab' | 'id' | 'was' | 'filter'>
  readonly isOpen: boolean
  /** `Q12`, when the thing has a number. */
  readonly number: string | undefined
  readonly answer: EventOf<'settled'> | undefined
  /** The line that says how it was settled; none while it is open. */
  readonly answered: readonly StatusLine[]
}

function matterBase(event: Matter, events: readonly WorkEvent[], isOpen: boolean): MatterBase {
  const settled = events.find((one) => {
    return one.type === 'settled' && one.event === event.id
  })
  const answer = settled?.type === 'settled' ? settled : undefined
  const number = 'q' in event && event.q !== undefined ? `Q${event.q}` : undefined
  const answered = answer
    ? [
        line(answer.how === 'answered' ? 'Answered' : 'Settled', [
          ...text(answer.answer ?? answer.how),
          { time: answer.at },
        ]),
      ]
    : []
  return {
    row: { tab: 'waiting', id: number ?? event.id, was: [event.id], filter: isOpen ? 'open' : 'done' },
    isOpen,
    number,
    answer,
    answered,
  }
}

/** The state of a thing to settle: `open` (or `put off`) while it is, else how it was settled. */
function stateOfMatter(base: MatterBase, wordWhileOpen: 'open' | 'put off'): State {
  if (base.isOpen) {
    return { word: wordWhileOpen, tone: wordWhileOpen === 'put off' ? 'idle' : 'open' }
  }
  return { word: base.answer?.how ?? 'settled', tone: 'done' }
}

function deferredRow(event: EventOf<'deferred'>, base: MatterBase): StatusRow {
  return {
    ...base.row,
    group: base.isOpen ? 'later' : 'answered',
    state: stateOfMatter(base, 'put off'),
    ...titled(event.what),
    cells: { holds: text(`until ${event.until}`), work: workOf(event.work) },
    newsAt: newest(event.at, base.answer?.at),
    ...(base.isOpen ? { acts: { settle: event.id } } : {}),
    blocks: [[{ lines: base.answered }]],
    record: recordOf(event, ['what', 'until']),
  }
}

function proposalRow(event: EventOf<'law-proposal'>, base: MatterBase): StatusRow {
  return {
    ...base.row,
    group: base.isOpen ? 'decide' : 'answered',
    state: stateOfMatter(base, 'open'),
    ...(base.isOpen ? { count: 1 } : {}),
    ...titled(event.text),
    cells: { name: text(base.number ?? ''), work: workOf(event.work) },
    newsAt: newest(event.at, base.answer?.at),
    ...(base.number ? { answerAs: base.number } : {}),
    ...(base.isOpen
      ? {
          acts: { proposal: { change: event.change, ...(event.law ? { law: event.law } : {}), text: event.text } },
        }
      : {}),
    options: [
      { say: 'yes', means: 'Make it so.' },
      { say: 'no', means: 'Leave the laws as they are.' },
    ],
    blocks: [[{ lines: [line('A law', text(lawChange(event))), ...said('Why', event.reason), ...base.answered] }]],
    record: recordOf(event, ['text', 'change', 'law', 'reason']),
  }
}

/** The options of a question as buttons: each with what the owner types for it, the recommended one first. */
function optionsOf(asked: EventOf<'awaiting-owner'>): StatusOption[] {
  // The words are used only when there is one per option: else a button could copy the word of another option
  const says = asked.says?.length === asked.options.length ? asked.says : undefined
  return asked.options.map((means, i) => {
    return {
      ...(says?.[i] ? { say: says[i] } : {}),
      means,
      ...(asked.pick && i === 0 ? { pick: true as const } : {}),
    }
  })
}

function questionRow(event: EventOf<'awaiting-owner'>, base: MatterBase, events: readonly WorkEvent[]): StatusRow {
  const asked = questionAsNow(events, event)
  const lastRewording = events.findLast((one) => {
    return one.type === 'question-reworded' && one.of.trim().toLowerCase() === base.number?.toLowerCase()
  })
  const groupWhileOpen = asked.kind === 'action' ? 'do' : 'decide'
  return {
    ...base.row,
    group: base.isOpen ? groupWhileOpen : 'answered',
    state: stateOfMatter(base, 'open'),
    ...(base.isOpen ? { count: 1 } : {}),
    ...titled(asked.question),
    cells: { name: text(base.number ?? ''), holds: text(asked.holdsUp ?? ''), work: workOf(event.work) },
    newsAt: newest(event.at, base.answer?.at, lastRewording?.at),
    ...(base.number ? { answerAs: base.number } : {}),
    options: optionsOf(asked),
    blocks: [
      [
        {
          lines: [
            ...said('Why', asked.why),
            ...said('How', asked.how),
            ...said('Holds up', asked.holdsUp),
            ...said("Claude's pick", asked.pick),
            ...base.answered,
          ],
        },
      ],
    ],
    record: [
      line('Asked', [{ time: event.at }, { dim: `by ${WHO_RECORDED[event.by]}` }]),
      ...(lastRewording ? [line('Said anew', [{ time: lastRewording.at }])] : []),
      ...(event.work ? [line('Piece of work', [{ ref: event.work }])] : []),
      line('Id', [{ code: event.id }]),
    ],
  }
}

/** A question to the owner, a proposed law, or something put off, as its row on "Waiting on you". */
function matterRow(event: Matter, events: readonly WorkEvent[], isOpen: boolean): StatusRow {
  const base = matterBase(event, events, isOpen)
  if (event.type === 'deferred') {
    return deferredRow(event, base)
  }
  return event.type === 'law-proposal' ? proposalRow(event, base) : questionRow(event, base, events)
}

/** Whether a row of "Waiting on you" says what it holds up: those stand first. */
function holdsSomethingUp(row: StatusRow): boolean {
  return (row.cells.holds?.length ?? 0) > 0 && row.group !== 'later'
}

const byHoldingUp = (a: StatusRow, b: StatusRow) => {
  return Number(holdsSomethingUp(b)) - Number(holdsSomethingUp(a))
}

/** Waiting on you: what is open oldest first, what holds something up before the rest; then what is answered. */
export function waitingRows(events: readonly WorkEvent[], open: ReadonlySet<string>): StatusRow[] {
  const matters = events.flatMap((event) => {
    const isMatter = event.type === 'awaiting-owner' || event.type === 'law-proposal' || event.type === 'deferred'
    return isMatter ? [matterRow(event, events, open.has(event.id))] : []
  })
  const stillOpen = matters.filter((row) => {
    return row.filter === 'open'
  })
  const settled = matters.filter((row) => {
    return row.filter !== 'open'
  })
  return [...stillOpen.sort(byHoldingUp), ...settled.reverse()]
}

/**
 * The questions shown on Now: those that hold something up, the newest few. One of the old shape, with no kind, may
 * hold something up, so it is shown. Each is the same row in Now's columns; its tab's number counts it once, on its
 * own tab.
 */
export function questionsForNow(waiting: readonly StatusRow[], events: readonly WorkEvent[]): StatusRow[] {
  const askedOfId = new Map(
    events.flatMap((event) => {
      return event.type === 'awaiting-owner' ? [[event.id, questionAsNow(events, event)] as const] : []
    })
  )
  const isForNow = (row: StatusRow) => {
    if (row.filter !== 'open' || !['decide', 'do'].includes(row.group)) {
      return false
    }
    const question = askedOfId.get(row.was?.[0] ?? '')
    const isKnownToHoldNothingUp = question?.kind !== undefined && !question.holdsUp
    return !isKnownToHoldNothingUp
  }
  return waiting
    .filter(isForNow)
    .sort((a, b) => {
      return byHoldingUp(a, b) || byNewestNews(a, b)
    })
    .slice(0, FEW)
    .map((row) => {
      const { count: _count, ...same } = row
      return {
        ...same,
        tab: 'now',
        group: 'you',
        cells: { name: row.cells.name ?? [], who: row.cells.holds ?? [] },
      }
    })
}
