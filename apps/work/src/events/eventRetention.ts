import type { WrittenEvent } from './writtenEvent'
import type { EventType } from './writtenEvent'
import { daysToMs } from '@bemoje/date/daysToMs'

/** What is over for longer than this is left out. */
const KEPT_AFTER_OVER_MS = daysToMs(7)

/**
 * What the hooks record of a session and of an agent, and the gates of their passing: of use while it is new, and with
 * no work nothing ever closes it.
 */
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
 * - the events of a work closed that long ago, and the settling of a thing of it;
 * - of the events that name no work (nothing closes them): what the hooks record once it is that old, and a thing
 *   settled that long ago with its settling.
 *
 * @param now - Milliseconds since 1970.
 */
export function withoutLongClosed(events: readonly WrittenEvent[], now: number): WrittenEvent[] {
  const isOlderThanAWeek = (event: WrittenEvent) => {
    return now - Date.parse(event.at) > KEPT_AFTER_OVER_MS
  }
  const closed = worksClosedLongAgo(events, isOlderThanAWeek)
  const byId = new Map(
    events.map((event) => {
      return [event.id, event]
    })
  )
  const settledLongAgo = idsSettledLongAgo(events, { byId, isOlderThanAWeek })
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
    return !settledLongAgo.has(event.id)
  })
}

/** The handles of the works closed long ago. */
function worksClosedLongAgo(
  events: readonly WrittenEvent[],
  isOlderThanAWeek: (event: WrittenEvent) => boolean
): Set<string> {
  return new Set(
    events.flatMap((event) => {
      return event.type === 'work-closed' && event.work && isOlderThanAWeek(event) ? [event.work] : []
    })
  )
}

/** The ids of what was settled long ago and of its settling: they go together, when neither names a work. */
function idsSettledLongAgo(
  events: readonly WrittenEvent[],
  context: {
    readonly byId: ReadonlyMap<string, WrittenEvent>
    readonly isOlderThanAWeek: (event: WrittenEvent) => boolean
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
