import type { Task } from '../tasks/tasks'
import type { Work } from './works'
import type { WrittenEvent } from '../events/writtenEvent'
import { located } from './workFolders'
import { worksOf } from './works'
import { readEvents } from '../database/eventsTable'
import { tasksOf } from '../tasks/tasks'
import { withoutLongClosed } from '../events/eventRetention'

/**
 * The events not long over (`withoutLongClosed`), and their works and tasks where their folders are now: what the site
 * and the status show.
 */
export type ShownWeek = {
  readonly events: readonly WrittenEvent[]
  readonly works: readonly Work[]
  readonly tasks: readonly Task[]
}

/**
 * The events, the works and the tasks of the main checkout's week of work.
 *
 * @param now - Milliseconds since 1970.
 */
export function shownWeek(mainCheckout: string, now: number): ShownWeek {
  const events = withoutLongClosed(readEvents(mainCheckout), now)
  const works = worksOf(events).map((work) => {
    return located(mainCheckout, work)
  })
  const tasks = tasksOf(events).map((task) => {
    return located(mainCheckout, task)
  })
  return { events, works, tasks }
}
