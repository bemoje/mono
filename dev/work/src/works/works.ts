import type { WrittenEvent } from '../events/writtenEvent'
import type { CloseOutcome } from '../events/writtenEvent'
import { directoryOfHandle } from './workNames'
import { numberOfHandle } from './workNames'
import { requireOneOpen } from './workOrTask'

/**
 * A work as the events say it: opened by one event and ended by another. An event names it by its handle, a commit by a
 * line `Work: <handle>`, a sub agent's brief by the same line.
 */
export type Work = {
  readonly kind: 'work'
  readonly handle: string
  readonly number: number
  readonly title: string
  /** ISO. */
  readonly openedAt: string
  /** Its directory of papers where it was made, from the main checkout, with `/`: not where it is once it has moved. */
  readonly directory: string
  /** What it came from: the handle of a work or a task, or the id of an event. */
  readonly from?: string
  readonly closed?: { readonly at: string; readonly outcome: CloseOutcome }
}

/** Every work the events hold, in the order opened. */
export function worksOf(events: readonly WrittenEvent[]): Work[] {
  return events.flatMap((event) => {
    if (event.type !== 'work-opened' || !event.work) {
      return []
    }
    const number = numberOfHandle(event.work)
    if (number === undefined) {
      return []
    }
    const closing = events.find((other) => {
      return other.type === 'work-closed' && other.work === event.work
    })
    return [
      {
        kind: 'work',
        handle: event.work,
        number,
        title: event.title,
        openedAt: event.at,
        directory: directoryOfHandle(event.at, event.work),
        ...(event.from ? { from: event.from } : {}),
        ...(closing?.type === 'work-closed' ? { closed: { at: closing.at, outcome: closing.outcome } } : {}),
      },
    ]
  })
}

/**
 * The one open work a word names; with no word, the one open work there is.
 *
 * @throws When none or several are named: the message lists the open works.
 */
export function requireOneOpenWork(works: readonly Work[], word: string | undefined): Work {
  return requireOneOpen(works, word, {
    them: 'works',
    unnamed: 'no --work is given',
    none: 'no work is open: yarn work open opens one',
  })
}
