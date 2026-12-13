/** An event in words: its own text, its kind, and the record of what its row did not show. */
import type { EventOf } from './rowValues'
import type { StatusLine } from '../../page/statusPage'
import { WHO_RECORDED } from './rowValues'
import type { WorkEvent } from '../../events/workEvents'
import type { WorkEventType } from '../../events/workEvents'
import { cited } from './rowValues'
import { line } from './rowValues'

const SHORT_SHA_LENGTH = 10

/** What an event of each type says: its own text, never a shorter wording of it. */
const TEXT_OF_EVENT: { readonly [Type in WorkEventType]: (event: EventOf<Type>) => string } = {
  'session-started': (event) => {
    return `session started (${event.how})`
  },
  'work-opened': (event) => {
    return event.title
  },
  'agent-dispatched': (event) => {
    return `${event.role ? `${event.role}: ` : ''}${event.what}`
  },
  'agent-joined': (event) => {
    return `${event.role}${event.what ? `: ${event.what}` : ''}`
  },
  'agent-reported': (event) => {
    return event.did
  },
  'work-closed': (event) => {
    return event.outcome === 'done' ? 'done' : 'given up'
  },
  'awaiting-owner': (event) => {
    return event.question
  },
  'question-reworded': (event) => {
    return `${event.of} said anew${event.question ? `: ${event.question}` : ''}`
  },
  'deferred': (event) => {
    return `${event.what} (until ${event.until})`
  },
  'law-proposal': (event) => {
    return `${lawChange(event)}: ${event.text}`
  },
  'law-doubted': (event) => {
    return `${cited(event.law)}: ${event.missing}`
  },
  'law-broken': (event) => {
    return `${cited(event.law)}: ${event.what}`
  },
  'blocked': (event) => {
    return event.on
  },
  'found': (event) => {
    return `${event.where}: ${event.what}`
  },
  'settled': (event) => {
    return `${event.how}${event.answer ? `: ${event.answer}` : ''}`
  },
  'decision': (event) => {
    return event.what
  },
  'order-set': (event) => {
    return event.list.join('; ')
  },
  'note': (event) => {
    return event.text
  },
  'task-done': (event) => {
    return `task ${event.task}: ${event.why}`
  },
  'commit-placed': (event) => {
    return `${event.commit.slice(0, SHORT_SHA_LENGTH)}: ${event.task === undefined ? 'no task' : `task ${event.task}`}`
  },
}

export function eventText(event: WorkEvent): string {
  // The table has a function for each type, which takes an event of that type: the pair is one the type cannot say
  return (TEXT_OF_EVENT[event.type] as (event: WorkEvent) => string)(event)
}

/** The fields of each type that `eventText` has said: a row that shows the text does not list them again. */
export const SAID_BY_TEXT: Readonly<Record<WorkEventType, readonly string[]>> = {
  'session-started': ['how'],
  'work-opened': ['title'],
  'agent-dispatched': ['what', 'role'],
  'agent-joined': ['role', 'what'],
  'agent-reported': ['did'],
  'work-closed': ['outcome'],
  'awaiting-owner': ['question'],
  'question-reworded': ['of', 'question'],
  'deferred': ['what', 'until'],
  'law-proposal': ['change', 'law', 'text'],
  'law-doubted': ['law', 'missing'],
  'law-broken': ['law', 'what'],
  'blocked': ['on'],
  'found': ['where', 'what'],
  'settled': ['how', 'answer'],
  'decision': ['what'],
  'order-set': ['list'],
  'note': ['text'],
  'task-done': ['task', 'why'],
  'commit-placed': ['commit', 'task'],
}

/** The kinds of event whose word is not their type's. */
const KIND_OF_EVENT: Partial<Record<WorkEventType, string>> = {
  'awaiting-owner': 'question',
  'work-opened': 'opened',
  'work-closed': 'closed',
  'order-set': 'order set',
  'law-doubted': 'law in doubt',
}

/** An event's kind in words: what stands in front of its text. */
export function eventKind(event: WorkEvent): string {
  return KIND_OF_EVENT[event.type] ?? event.type.replaceAll('-', ' ')
}

/** What a proposal does to the laws: `new`, or `repeal of` the law it names. */
export function lawChange(event: EventOf<'law-proposal'>): string {
  return `${event.change}${event.law ? ` of ${cited(event.law)}` : ''}`
}

/** The fields of an event that are its own text or shown elsewhere in its record. */
const NOT_IN_RECORD = new Set(['at', 'by', 'type', 'id', 'q'])

/** One field of an event as a line of its record: a piece as a jump to it, an ID as code, the rest as Markdown. */
function recordLine(key: string, value: unknown): StatusLine {
  if (key === 'work') {
    return line('Piece of work', [{ ref: String(value) }])
  }
  if (key === 'agent' || key === 'session') {
    return line(key, [{ code: String(value) }])
  }
  return line(key, [{ md: typeof value === 'string' ? value : JSON.stringify(value) }])
}

/** Every field of an event that its row did not show, as its record. */
export function recordOf(event: WorkEvent, shown: readonly string[]): StatusLine[] {
  const fields = Object.entries(event).filter(([key, value]) => {
    return value !== undefined && !NOT_IN_RECORD.has(key) && !shown.includes(key)
  })
  return [
    line('Recorded', [{ time: event.at }, { dim: `by ${WHO_RECORDED[event.by]}` }]),
    ...fields.map(([key, value]) => {
      return recordLine(key, value)
    }),
    line('Id', [{ code: event.id }]),
  ]
}
