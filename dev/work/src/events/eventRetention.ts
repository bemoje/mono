import type { WrittenEvent } from './writtenEvent'
import type { EventType } from './writtenEvent'
import { daysToMs } from '@bemoje/date/daysToMs'
import { queuedItemsOf } from '../queue/queuedItems'

// What is over for longer than this is left out
const KEPT_AFTER_OVER_MS = daysToMs(7)

// What the hooks record of a session and of an agent, and the gates of their
// passing: of use while it is new, and with no work or task nothing ever closes
// it
const HOOK_RECORD_TYPES: ReadonlySet<EventType> = new Set([
  'session-started',
  'agent-dispatched',
  'agent-joined',
  'agent-reported',
  'gate-passed',
])

/**
 * `events` without what is over for more than a week before `now`: only what is open is kept at hand. A thing to
 * settle that is still open stays, however old. Left out:
 *
 * - the events of a work or a task closed that long ago, and the settling of a thing of it;
 * - of the events that name neither (nothing closes them): what the hooks record once it is that old, and a thing
 *   settled that long ago with its settling. A `gate-passed` names no work, so it stays while a work or task opened
 *   before it is still open: it may be of that one;
 * - every event of a queued item dropped that long ago, or that became a work or a task closed that long ago;
 * - an asking to start something left open that is left out.
 */
export function withoutLongClosed(
  events: readonly WrittenEvent[],
  /** Milliseconds since 1970. */
  now: number
): WrittenEvent[] {
  const isOlderThanAWeek = (event: WrittenEvent) => {
    return now - Date.parse(event.at) > KEPT_AFTER_OVER_MS
  }
  const closed = closedLongAgo(events, isOlderThanAWeek)
  const byId = new Map(
    events.map((event) => {
      return [event.id, event]
    })
  )
  const settledLongAgo = idsSettledLongAgo(events, { byId, isOlderThanAWeek })
  const openedTimes = openedTimesOfOpen(events)
  const queuedLongOver = new Set(
    queuedItemsOf(events).flatMap((item) => {
      const isOver = settledLongAgo.has(item.id) || (item.became !== undefined && closed.has(item.became))
      return isOver ? [item.handle] : []
    })
  )
  const kept = events.filter((event) => {
    if ('queued' in event && event.queued !== undefined && queuedLongOver.has(event.queued)) {
      return false
    }
    const owner = ownerOf(event)
    if (owner) {
      return !closed.has(owner)
    }
    if (event.type === 'gate-passed') {
      return (
        !isOlderThanAWeek(event) ||
        openedTimes.some((openedAt) => {
          return openedAt <= Date.parse(event.at)
        })
      )
    }
    if (HOOK_RECORD_TYPES.has(event.type)) {
      return !isOlderThanAWeek(event)
    }
    const settledOwner = event.type === 'settled' ? ownerOf(byId.get(event.event)) : undefined
    return settledOwner && closed.has(settledOwner) ? false : !settledLongAgo.has(event.id)
  })
  return withoutAskingsOfGone(kept)
}

// An asking to start something left open goes with what it names
function withoutAskingsOfGone(events: readonly WrittenEvent[]): WrittenEvent[] {
  const ids = new Set(
    events.map((event) => {
      return event.id
    })
  )
  return events.filter((event) => {
    return event.type !== 'start-asked' || event.event === undefined || ids.has(event.event)
  })
}

// The handle of the work or task an event is of; none of an event of neither
function ownerOf(event: WrittenEvent | undefined): string | undefined {
  return event?.work ?? event?.task
}

// When the works and tasks not closed were opened, in milliseconds since 1970
function openedTimesOfOpen(events: readonly WrittenEvent[]): number[] {
  const closedOwners = new Set(
    events.flatMap((event) => {
      const owner = ownerOf(event)
      return (event.type === 'work-closed' || event.type === 'task-closed') && owner ? [owner] : []
    })
  )
  return events.flatMap((event) => {
    const owner = ownerOf(event)
    const isOpening = event.type === 'work-opened' || event.type === 'task-opened'
    return isOpening && owner && !closedOwners.has(owner) ? [Date.parse(event.at)] : []
  })
}

// The handles of the works and tasks closed long ago
function closedLongAgo(
  events: readonly WrittenEvent[],
  isOlderThanAWeek: (event: WrittenEvent) => boolean
): Set<string> {
  return new Set(
    events.flatMap((event) => {
      const isClose = event.type === 'work-closed' || event.type === 'task-closed'
      const owner = ownerOf(event)
      return isClose && owner && isOlderThanAWeek(event) ? [owner] : []
    })
  )
}

// The ids of what was settled long ago and of its settling: they go together,
// when neither names a work or task
function idsSettledLongAgo(
  events: readonly WrittenEvent[],
  context: {
    readonly byId: ReadonlyMap<string, WrittenEvent>
    readonly isOlderThanAWeek: (event: WrittenEvent) => boolean
  }
): Set<string> {
  return new Set(
    events.flatMap((event) => {
      if (event.type !== 'settled' || ownerOf(event) || !context.isOlderThanAWeek(event)) {
        return []
      }
      return ownerOf(context.byId.get(event.event)) ? [] : [event.id, event.event]
    })
  )
}
