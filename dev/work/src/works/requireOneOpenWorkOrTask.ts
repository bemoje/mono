import type { WorkOrTask } from './workOrTask'
import type { WrittenEvent } from '../events/writtenEvent'
import { requireOneOpen } from './workOrTask'
import { tasksOf } from '../tasks/tasks'
import { worksOf } from './works'

/**
 * The one open work or task a word names; with no word, the one open there is.
 *
 * @throws When none or several are named: the message lists the open ones.
 */
export function requireOneOpenWorkOrTask(events: readonly WrittenEvent[], name: string | undefined): WorkOrTask {
  return requireOneOpen([...worksOf(events), ...tasksOf(events)], name, {
    them: 'works and tasks',
    unnamed: 'no name is given',
    none: 'no work or task is open',
  })
}
