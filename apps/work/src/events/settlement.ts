import type { WorkEvent } from './workEvent'

/** What settled a thing: when, who, how, and the answer when there was one. */
export type Settlement = {
  readonly at: string
  readonly by: WorkEvent['by']
  /** `answered`, `done`, `dropped` (a `settled`), `given-up` (a piece closed), `repealed` (a law). */
  readonly how: string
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

/** What a `settled` or a `work-closed` event says of the thing it settled. */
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
