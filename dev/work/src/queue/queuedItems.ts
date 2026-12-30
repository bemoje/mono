import type { WrittenEvent } from '../events/writtenEvent'
import { numberOfQueuedHandle } from '../works/workNames'

/**
 * A thing to do later that has no spec yet, with the words that start it. Started, it becomes a work or a task: from
 * then on that one stands for it, and it closes with it.
 */
export type QueuedItem = {
  readonly kind: 'queued'
  /** The id of its event: what settles it when it is dropped. */
  readonly id: string
  readonly handle: string
  readonly number: number
  readonly title: string
  /** What starts it: a slash command, or a sentence. */
  readonly start: string
  /** ISO. */
  readonly queuedAt: string
  /** When the owner asked on the site to start it; none once it is started. */
  readonly startAskedAt?: string
  readonly startedAt?: string
  /** The handle of the work or task it became. */
  readonly became?: string
  /** When it was dropped, or the work or task it became closed. */
  readonly closed?: { readonly at: string }
}

type StartEvent = Extract<WrittenEvent, { readonly type: 'start-asked' | 'started' }>

/** Every queued item the events hold, in the order queued. */
export function queuedItemsOf(events: readonly WrittenEvent[]): QueuedItem[] {
  return events.flatMap((event) => {
    const number = event.type === 'queued' ? numberOfQueuedHandle(event.queued) : undefined
    if (event.type !== 'queued' || number === undefined) {
      return []
    }
    const { id, queued: handle, title, start, at: queuedAt } = event
    const own = { kind: 'queued', id, handle, number, title, start, queuedAt } as const
    return [{ ...own, ...progressOf(own, events) }]
  })
}

/** Those that still stand for themselves: neither dropped, nor a work or a task by now. */
export function waitingQueuedItems(events: readonly WrittenEvent[]): QueuedItem[] {
  return queuedItemsOf(events).filter((item) => {
    return !item.closed && item.became === undefined
  })
}

function progressOf(
  item: Pick<QueuedItem, 'id' | 'handle'>,
  events: readonly WrittenEvent[]
): Pick<QueuedItem, 'startAskedAt' | 'startedAt' | 'became' | 'closed'> {
  const own = events.filter((event): event is StartEvent => {
    return (event.type === 'start-asked' || event.type === 'started') && event.queued === item.handle
  })
  const started = own.find((event) => {
    return event.type === 'started'
  })
  const became = own
    .filter((event) => {
      return event.type === 'started'
    })
    .map(ownerOf)
    .find(Boolean)
  const asked = started ? undefined : own[0]
  const closing = events.find((event) => {
    return (
      (event.type === 'settled' && event.event === item.id) ||
      ((event.type === 'work-closed' || event.type === 'task-closed') &&
        became !== undefined &&
        ownerOf(event) === became)
    )
  })
  return {
    ...(asked ? { startAskedAt: asked.at } : {}),
    ...(started ? { startedAt: started.at } : {}),
    ...(became ? { became } : {}),
    ...(closing ? { closed: { at: closing.at } } : {}),
  }
}

function ownerOf(event: WrittenEvent): string | undefined {
  return event.work ?? event.task
}
