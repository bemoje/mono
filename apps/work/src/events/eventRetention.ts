import type { WorkEvent } from './workEvent'
import type { WorkEventType } from './workEvent'
import { daysToMs } from '@bemoje/date/daysToMs'

/** What is over for longer than this is left out. */
const KEPT_AFTER_OVER_MS = daysToMs(7)

/**
 * What the hooks record of a session and of an agent, and the gates of their passing: of use while it is new, and with
 * no piece of work nothing ever closes it.
 */
const HOOK_RECORD_TYPES: ReadonlySet<WorkEventType> = new Set([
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
 * - the events of a piece closed that long ago, and the settling of a thing of it;
 * - of the events that name no piece (nothing closes them): what the hooks record once it is that old, a thing settled
 *   that long ago with its settling, and an order a later one replaced that long ago.
 *
 * @param now - Milliseconds since 1970.
 */
export function withoutLongClosed(events: readonly WorkEvent[], now: number): WorkEvent[] {
  const isOlderThanAWeek = (event: WorkEvent) => {
    return now - Date.parse(event.at) > KEPT_AFTER_OVER_MS
  }
  const closed = piecesClosedLongAgo(events, isOlderThanAWeek)
  const byId = new Map(
    events.map((event) => {
      return [event.id, event]
    })
  )
  const settledLongAgo = idsSettledLongAgo(events, { byId, isOlderThanAWeek })
  const latestOrder = events.findLast((event) => {
    return event.type === 'order-set'
  })
  return events.filter((event) => {
    if (event.work) {
      return !closed.has(event.work)
    }
    if (HOOK_RECORD_TYPES.has(event.type)) {
      return !isOlderThanAWeek(event)
    }
    if (event.type === 'settled' && closed.has(byId.get(event.event)?.work ?? '')) {
      return false
    }
    if (event.type === 'order-set') {
      return event === latestOrder || !isOlderThanAWeek(event)
    }
    return !settledLongAgo.has(event.id)
  })
}

/** The handles of the pieces closed long ago. */
function piecesClosedLongAgo(
  events: readonly WorkEvent[],
  isOlderThanAWeek: (event: WorkEvent) => boolean
): Set<string> {
  return new Set(
    events.flatMap((event) => {
      return event.type === 'work-closed' && event.work && isOlderThanAWeek(event) ? [event.work] : []
    })
  )
}

/** The ids of what was settled long ago and of its settling: they go together, when neither names a piece. */
function idsSettledLongAgo(
  events: readonly WorkEvent[],
  context: {
    readonly byId: ReadonlyMap<string, WorkEvent>
    readonly isOlderThanAWeek: (event: WorkEvent) => boolean
  }
): Set<string> {
  return new Set(
    events.flatMap((event) => {
      if (event.type !== 'settled' || event.work || !context.isOlderThanAWeek(event)) {
        return []
      }
      return context.byId.get(event.event)?.work ? [] : [event.id, event.event]
    })
  )
}
