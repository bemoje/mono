/**
 * The works, as the events say them: a work is a label on the branch at hand, opened by a `work-opened`
 * and ended by a `work-closed`. It has no branch and no pull request: an event names it by its handle, a commit by a
 * line `Work: <handle>`, a sub agent's brief by the same line.
 */
import type { WrittenEvent } from '../events/writtenEvent'
import type { CloseOutcome } from '../events/writtenEvent'
import { numberOfHandle } from './workNames'
import { workFolder } from './workNames'

export type Work = {
  readonly handle: string
  readonly number: number
  readonly title: string
  /** ISO. */
  readonly openedAt: string
  /**
   * Its folder of papers where it was made, from the main checkout, with `/`; ./workFolders.ts `locatedWork` says
   * where it is now. It may not be there: a work needs no papers.
   */
  readonly folder: string
  /** Its design and its plan, as paths from the main checkout. */
  readonly design?: string
  readonly plan?: string
  /** Which of the plan's subtasks are its own; all of them when none are said. */
  readonly tasks?: readonly number[]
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
        handle: event.work,
        number,
        title: event.title,
        openedAt: event.at,
        folder: workFolder(event.at, event.work),
        ...(event.design ? { design: event.design } : {}),
        ...(event.plan ? { plan: event.plan } : {}),
        ...(event.tasks?.length ? { tasks: event.tasks } : {}),
        ...(closing?.type === 'work-closed' ? { closed: { at: closing.at, outcome: closing.outcome } } : {}),
      },
    ]
  })
}

/** The works a word names: a number (`7`, `w-7`, `#7`), a handle, or a part of a title or handle, in any case. */
export function worksNamedBy(works: readonly Work[], word: string): Work[] {
  const asked = word.trim().toLowerCase()
  const digits = /^(?:w-|#)?(\d+)$/.exec(asked)?.[1]
  if (digits !== undefined) {
    return works.filter((work) => {
      return work.number === Number(digits)
    })
  }
  const exact = works.filter((work) => {
    return work.handle === asked
  })
  if (exact.length > 0) {
    return exact
  }
  return works.filter((work) => {
    return work.handle.includes(asked) || work.title.toLowerCase().includes(asked)
  })
}

/**
 * The one open work a word names; with no word, the one open work there is.
 *
 * @throws {Error} When none or several are named: the message lists the open works.
 */
export function requireOneOpenWork(works: readonly Work[], word: string | undefined): Work {
  const open = works.filter((work) => {
    return !work.closed
  })
  const named = word === undefined ? open : worksNamedBy(open, word)
  if (named.length === 1) {
    // There is one
    return named[0]!
  }
  const list = open.map((work) => {
    return `${work.handle} (${work.title})`
  })
  const asked = word === undefined ? 'no --work is given' : `"${word}" names ${named.length} of them`
  throw new Error(
    list.length > 0
      ? `${asked}, and the open works are: ${list.join(', ')}`
      : `no work is open: yarn work open --title "<short title>" opens one`
  )
}
