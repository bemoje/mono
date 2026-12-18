/**
 * The tasks, as the events say them: a thing done right away, with no spec, of no work, opened by a `task-opened`
 * (`yarn work task`, or the dispatch hook for an agent whose brief names neither a work nor a task) and ended by a
 * `task-closed`. An event names it by its handle, a commit and a sub agent's brief by a line `Task: <handle>`.
 */
import type { CloseOutcome } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'
import { folderOfHandle } from '../works/workNames'
import { numberOfTaskHandle } from '../works/workNames'
import { requireOneOpen } from '../works/workOrTask'

export type Task = {
  readonly kind: 'task'
  readonly handle: string
  readonly number: number
  readonly title: string
  /** ISO. */
  readonly openedAt: string
  /** Who opened it: `hook` for an agent whose brief named neither a work nor a task. */
  readonly openedBy: WrittenEvent['by']
  /** Its folder where it was made, from the main checkout, with `/`: ../works/workFolders.ts says where it is now. */
  readonly folder: string
  readonly closed?: { readonly at: string; readonly outcome: CloseOutcome }
}

/** Every task the events hold, in the order opened. */
export function tasksOf(events: readonly WrittenEvent[]): Task[] {
  return events.flatMap((event) => {
    if (event.type !== 'task-opened') {
      return []
    }
    const number = numberOfTaskHandle(event.task)
    if (number === undefined) {
      return []
    }
    const closing = events.find((other) => {
      return other.type === 'task-closed' && other.task === event.task
    })
    return [
      {
        kind: 'task',
        handle: event.task,
        number,
        title: event.title,
        openedAt: event.at,
        openedBy: event.by,
        folder: folderOfHandle(event.at, event.task),
        ...(closing?.type === 'task-closed' ? { closed: { at: closing.at, outcome: closing.outcome } } : {}),
      },
    ]
  })
}

/**
 * The one open task a word names; with no word, the one open task there is.
 *
 * @throws {Error} When none or several are named: the message lists the open tasks.
 */
export function requireOneOpenTask(tasks: readonly Task[], word: string | undefined): Task {
  return requireOneOpen(tasks, word, {
    them: 'tasks',
    unnamed: 'no --task is given',
    none: 'no task is open: yarn work task --title "<short title>" opens one',
  })
}
