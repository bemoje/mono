import type { Task } from '../tasks/tasks'
import type { Work } from './works'
import type { RunGit } from '../git/runGit'
import type { WrittenEvent } from '../events/writtenEvent'
import { locatedTask } from './workFolders'
import { worksOf } from './works'
import { readEvents } from '../database/eventsTable'
import { shownWork } from './papers'
import { tasksOf } from '../tasks/tasks'
import { withoutLongClosed } from '../events/eventRetention'

/**
 * The events not long over (`withoutLongClosed`), and their works (`shownWork`) and tasks where their folders are now:
 * what the site and the status show.
 */
export type ShownWeek = {
  readonly events: readonly WrittenEvent[]
  readonly works: readonly Work[]
  readonly tasks: readonly Task[]
}

/**
 * The events, the works and the tasks of the main checkout's week of work.
 *
 * @param how.now - Milliseconds since 1970.
 */
export function shownWeek(mainCheckout: string, how: { readonly run: RunGit; readonly now: number }): ShownWeek {
  const events = withoutLongClosed(readEvents(mainCheckout), how.now)
  const works = worksOf(events).map((work) => {
    return shownWork(mainCheckout, work, how.run)
  })
  const tasks = tasksOf(events).map((task) => {
    return locatedTask(mainCheckout, task)
  })
  return { events, works, tasks }
}
