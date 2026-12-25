/**
 * The works, as the events say them: a work is a label on the branch at hand, opened by a `work-opened` and ended by
 * a `work-closed`. It has no branch and no pull request: an event names it by its handle, a commit by a line
 * `Work: <handle>`, a sub agent's brief by the same line.
 */
import type { WrittenEvent } from '../events/writtenEvent'
import type { CloseOutcome } from '../events/writtenEvent'
import { folderOfHandle } from './workNames'
import { numberOfHandle } from './workNames'
import { requireOneOpen } from './workOrTask'

export type Work = {
  readonly kind: 'work'
  readonly handle: string
  readonly number: number
  readonly title: string
  /** ISO. */
  readonly openedAt: string
  /**
   * Its folder of papers where it was made, from the main checkout, with `/`; ./workFolders.ts says where it is now.
   * It holds its `spec.md`; a work opened before there were specs may have none.
   */
  readonly folder: string
  /** An old work's design and plan, as paths from the main checkout. */
  readonly design?: string
  readonly plan?: string
  /** Which of an old work's plan's builds were its own (../works/oldForms.ts); all of them when none are said. */
  readonly ownBuilds?: readonly number[]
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
        folder: folderOfHandle(event.at, event.work),
        ...(event.design ? { design: event.design } : {}),
        ...(event.plan ? { plan: event.plan } : {}),
        ...(event.tasks?.length ? { ownBuilds: event.tasks } : {}),
        ...(closing?.type === 'work-closed' ? { closed: { at: closing.at, outcome: closing.outcome } } : {}),
      },
    ]
  })
}

/**
 * The one open work a word names; with no word, the one open work there is.
 *
 * @throws {Error} When none or several are named: the message lists the open works.
 */
export function requireOneOpenWork(works: readonly Work[], word: string | undefined): Work {
  return requireOneOpen(works, word, {
    them: 'works',
    unnamed: 'no --work is given',
    none: 'no work is open: yarn work open --spec <file> opens one',
  })
}
