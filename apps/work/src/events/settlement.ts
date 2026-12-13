import type { PieceOutcome } from './workEvent'
import type { SettledHow } from './workEvent'
import type { WorkEvent } from './workEvent'

/** What settled a thing: when, who, how, and the answer when there was one. */
export type Settlement = {
  readonly at: string
  readonly by: WorkEvent['by']
  /** As a `settled` says it, as a piece closed (`done`, `given-up`), or `repealed` (a law). */
  readonly how: SettledHow | PieceOutcome | 'repealed'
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
 * What a `settled` or a `work-closed` event says of the thing it settled.
 *
 * @throws {TypeError} For an event of another type.
 */
export function settlementOf(event: WorkEvent): Settlement {
  const { at, by } = event
  if (event.type === 'work-closed') {
    return { at, by, how: event.outcome }
  }
  if (event.type !== 'settled') {
    throw new TypeError(`a ${event.type} settles nothing`)
  }
  return { at, by, how: event.how, ...(event.answer === undefined ? {} : { answer: event.answer }) }
}
