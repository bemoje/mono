import type { Law } from '../laws/lawBook'
import type { WrittenEvent } from './writtenEvent'
import type { EventType } from './writtenEvent'

/** The types that stay open until a `settled` event names them. */
const TYPES_TO_SETTLE: ReadonlySet<EventType> = new Set([
  'awaiting-owner',
  'deferred',
  'law-proposal',
  'law-doubted',
  'law-broken',
  'blocked',
  'found',
])

/** The events that stay open until settled (`TYPES_TO_SETTLE`) and that no `settled` names; a doubt or a breach of a repealed law is not open. */
export function openMatters(events: readonly WrittenEvent[], laws: readonly Law[]): WrittenEvent[] {
  const settled = settledIds(events)
  return events.filter((event) => {
    return TYPES_TO_SETTLE.has(event.type) && !settled.has(event.id) && !isAboutRepealedLaw(event, laws)
  })
}

/** The ids the `settled` events of `events` name. */
function settledIds(events: readonly WrittenEvent[]): Set<string> {
  return new Set(
    events.flatMap((event) => {
      return event.type === 'settled' ? [event.event] : []
    })
  )
}

/**
 * Whether an event is a doubt or a breach of a law that has since been repealed: history, with nothing left to settle.
 * A proposal is not: one that names a repealed law asks the owner something still (to make it again, say).
 */
function isAboutRepealedLaw(event: WrittenEvent, laws: readonly Law[]): boolean {
  return event.type === 'law-doubted' || event.type === 'law-broken'
    ? Boolean(
        laws.find((law) => {
          return law.number === event.law
        })?.repealed
      )
    : false
}
