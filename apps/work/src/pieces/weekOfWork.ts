import type { Piece } from './pieces'
import type { RunGit } from '../git/runGit'
import type { WorkEvent } from '../events/workEvent'
import { piecesOf } from './pieces'
import { readEvents } from '../database/eventsTable'
import { shownPiece } from './papers'
import { withoutLongClosed } from '../events/eventRetention'

/** The events not long over (`withoutLongClosed`), and their pieces as shown (`shownPiece`): what the site and the status show. */
export type WeekOfWork = { readonly events: readonly WorkEvent[]; readonly pieces: readonly Piece[] }

/**
 * The events and the pieces of the main checkout's week of work.
 *
 * @param how.now - Milliseconds since 1970.
 */
export function weekOfWork(mainCheckout: string, how: { readonly run: RunGit; readonly now: number }): WeekOfWork {
  const events = withoutLongClosed(readEvents(mainCheckout), how.now)
  const pieces = piecesOf(events).map((piece) => {
    return shownPiece(mainCheckout, piece, how.run)
  })
  return { events, pieces }
}
