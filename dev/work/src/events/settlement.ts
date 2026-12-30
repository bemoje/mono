import type { CloseOutcome } from './writtenEvent'
import type { SettledHow } from './writtenEvent'
import type { WrittenEvent } from './writtenEvent'

/** What settled a thing: when, who, how, and the answer when there was one. */
export type Settlement = {
  readonly at: string
  readonly by: WrittenEvent['by']
  /**
   * As the settling event says it, as a work or a task closed (`'done'`,
   * `'given-up'`), or `'repealed'` (a law).
   */
  readonly how: SettledHow | CloseOutcome | 'repealed'
  readonly answer?: string
}

/** A write refused because what it would settle is settled already: the server answers it with a 409. */
export class AlreadySettledError extends Error {
  constructor(
    message: string,
    readonly settled: Settlement
  ) {
    super(message)
  }
}

/**
 * What the event that settled a thing, or closed a work or a task, says of it.
 *
 * @throws A TypeError for an event of another type.
 */
export function settlementOf(event: WrittenEvent): Settlement {
  const { at, by } = event
  if (event.type === 'work-closed' || event.type === 'task-closed') {
    return { at, by, how: event.outcome }
  }
  if (event.type !== 'settled') {
    throw new TypeError(`a ${event.type} settles nothing`)
  }
  return { at, by, how: event.how, ...(event.answer === undefined ? {} : { answer: event.answer }) }
}
