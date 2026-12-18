import type { Work } from './works'
import type { RunGit } from '../git/runGit'
import type { WrittenEvent } from '../events/writtenEvent'
import { worksOf } from './works'
import { readEvents } from '../database/eventsTable'
import { shownWork } from './papers'
import { withoutLongClosed } from '../events/eventRetention'

/** The events not long over (`withoutLongClosed`), and their works as shown (`shownWork`): what the site and the status show. */
export type ShownWeek = { readonly events: readonly WrittenEvent[]; readonly works: readonly Work[] }

/**
 * The events and the works of the main checkout's week of work.
 *
 * @param how.now - Milliseconds since 1970.
 */
export function shownWeek(mainCheckout: string, how: { readonly run: RunGit; readonly now: number }): ShownWeek {
  const events = withoutLongClosed(readEvents(mainCheckout), how.now)
  const works = worksOf(events).map((work) => {
    return shownWork(mainCheckout, work, how.run)
  })
  return { events, works }
}
