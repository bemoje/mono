import type { WorkEvent } from './workEvent'
import type { WorkEventType } from './workEvent'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/** What the hooks record of a session and of an agent: of use while it is new, and with no piece of work nothing ever closes it. */
const HOOK_RECORD_TYPES: ReadonlySet<WorkEventType> = new Set([
  'session-started',
  'agent-dispatched',
  'agent-joined',
  'agent-reported',
])

/**
 * `events` without what is over for more than a week before `now` (only what is open is kept at hand): those of a
 * piece of work closed that long ago; and, of the events that name no piece (nothing closes those, so they would stay
 * for ever), what the hooks record of sessions and agents once it is that old, a thing to settle that was settled
 * that long ago, with the event that settled it, the settling of a thing of such a closed piece, and an order that a
 * later one replaced that long ago. A thing to settle that is still open stays, however old.
 *
 * @param now - Milliseconds since 1970.
 */
export function withoutLongClosed(events: readonly WorkEvent[], now: number): WorkEvent[] {
  const old = (event: WorkEvent) => {
    return now - Date.parse(event.at) > WEEK_MS
  }
  const closed = new Set(
    events.flatMap((event) => {
      return event.type === 'work-closed' && event.work && old(event) ? [event.work] : []
    })
  )
  const byId = new Map(
    events.map((event) => {
      return [event.id, event]
    })
  )
  // A settled thing and its settling go together, when neither names a piece and the settling is old
  const settledLongAgo = new Set(
    events.flatMap((event) => {
      if (event.type !== 'settled' || event.work || !old(event)) {
        return []
      }
      return byId.get(event.event)?.work ? [] : [event.id, event.event]
    })
  )
  const latestOrder = events.findLast((event) => {
    return event.type === 'order-set'
  })
  return events.filter((event) => {
    if (event.work) {
      return !closed.has(event.work)
    }
    if (HOOK_RECORD_TYPES.has(event.type)) {
      return !old(event)
    }
    if (event.type === 'settled' && closed.has(byId.get(event.event)?.work ?? '')) {
      return false
    }
    if (event.type === 'order-set') {
      return event === latestOrder || !old(event)
    }
    return !settledLongAgo.has(event.id)
  })
}
