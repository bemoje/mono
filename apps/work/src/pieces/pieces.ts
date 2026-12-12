import type { WorkEvent } from '../events/workEvents'
import type { WorkOutcome } from '../events/workEvents'
import { inWriteTransaction } from '../events/workDb'
/**
 * The pieces of work, as the events say them (README, "Pieces of work"): a piece is a label on the branch at hand, opened by a `work-opened`
 * and ended by a `work-closed`. It has no branch and no pull request: an event names it by its handle, a commit by a
 * line `Work: <handle>`, a sub agent's brief by the same line.
 */
import { numberOfHandle } from './workNames'
import { readEventsIn } from '../events/eventStore'
import { takeNumbers } from '../events/workDb'
import { withWorkDb } from '../events/workDb'
import { workFolder } from './workNames'

const WORK_COUNTER = 'work'

export type WorkPiece = {
  readonly handle: string
  readonly number: number
  readonly title: string
  /** ISO. */
  readonly openedAt: string
  /** Its folder of papers, from the main checkout, with `/`. It may not be there: a piece needs no papers. */
  readonly folder: string
  /** Its design and its plan, as paths from the main checkout. */
  readonly design?: string
  readonly plan?: string
  /** Which of the plan's tasks are its own; all of them when none are said. */
  readonly tasks?: readonly number[]
  readonly closed?: { readonly at: string; readonly outcome: WorkOutcome }
}

/** Every piece the events hold, in the order opened. */
export function piecesOf(events: readonly WorkEvent[]): WorkPiece[] {
  return events.flatMap((event) => {
    const number = event.work === undefined ? undefined : numberOfHandle(event.work)
    if (event.type !== 'work-opened' || !event.work || number === undefined) {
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

/** The pieces a word names: a number (`7`, `w-7`, `#7`), a handle, or a part of a title or handle, in any case. */
export function findPieces(pieces: readonly WorkPiece[], word: string): WorkPiece[] {
  const asked = word.trim().toLowerCase()
  const number = /^(?:w-|#)?(\d+)$/.exec(asked)?.[1]
  if (number !== undefined) {
    return pieces.filter((piece) => {
      return piece.number === Number(number)
    })
  }
  const exact = pieces.filter((piece) => {
    return piece.handle === asked
  })
  if (exact.length > 0) {
    return exact
  }
  return pieces.filter((piece) => {
    return piece.handle.includes(asked) || piece.title.toLowerCase().includes(asked)
  })
}

/**
 * The one open piece a word names; with no word, the one open piece there is.
 *
 * @throws {Error} When none or several are named: the message lists the open pieces.
 */
export function oneOpenPiece(pieces: readonly WorkPiece[], word: string | undefined): WorkPiece {
  const open = pieces.filter((piece) => {
    return !piece.closed
  })
  const named = word === undefined ? open : findPieces(open, word)
  if (named.length === 1) {
    // There is one
    return named[0]!
  }
  const list = open.map((piece) => {
    return `${piece.handle} (${piece.title})`
  })
  const asked = word === undefined ? 'no --work is given' : `"${word}" names ${named.length} of them`
  throw new Error(
    list.length > 0
      ? `${asked}, and the open pieces of work are: ${list.join(', ')}`
      : `no piece of work is open: yarn work open --title "<short title>" opens one`
  )
}

/**
 * Takes the next piece's number, in one transaction: one more than the highest the events hold, or the counter's
 * when that is higher (the events of a piece closed long ago are dropped, its number is not given again).
 */
export function takeNextPieceNumber(main: string): number {
  return withWorkDb(main, (db) => {
    return inWriteTransaction(db, () => {
      const used = piecesOf(readEventsIn(db)).map((piece) => {
        return piece.number
      })
      return takeNumbers(db, WORK_COUNTER, { count: 1, atLeast: Math.max(0, ...used) + 1 })
    })
  })
}
