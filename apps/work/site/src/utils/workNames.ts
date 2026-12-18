/**
 * The names of a work or a task as the site writes them: `w-12`, `t-3`, its name, which is also its place
 * (`#/w-12`), made of its number; read back from its place or from its handle (`w-12-search-index`). And a commit's
 * short sha.
 */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import { SHORT_SHA_LENGTH } from '../../../src/works/commits'

/** A work's name and place: `w-12`. */
export type WorkPlace = `w-${number}`

/** A task's name and place: `t-3`. */
export type TaskPlace = `t-${number}`

/** The name and place of a work or a task. */
export type WorkOrTaskPlace = WorkPlace | TaskPlace

/** A work's place: `w-` and a number of at most six digits. */
const WORK_PLACE_PATTERN = /^w-[1-9]\d{0,5}$/
/** A task's place: `t-` and a number of at most six digits. */
const TASK_PLACE_PATTERN = /^t-[1-9]\d{0,5}$/
/** A name, or a handle: the name and the words of its title (as `src/works/workNames.ts` makes it). */
const NAME_OR_HANDLE_PATTERN = /^([wt]-[1-9]\d*)(?:-[a-z0-9]+)*$/

/** The name of a work or a task: `w-12`, `t-3`. */
export function workOrTaskNameOf(item: Pick<SiteWorkOrTask, 'kind' | 'number'>): WorkOrTaskPlace {
  return item.kind === 'task' ? taskNameOf(item) : `w-${item.number}`
}

/** The name of a task: `t-3`. */
export function taskNameOf(task: Pick<SiteWorkOrTask, 'number'>): TaskPlace {
  return `t-${task.number}`
}

/** Whether a place is a work's page. */
export function isWorkPlace(place: string): place is WorkPlace {
  return WORK_PLACE_PATTERN.test(place)
}

/** Whether a place is a task's page. */
export function isTaskPlace(place: string): place is TaskPlace {
  return TASK_PLACE_PATTERN.test(place)
}

/** Whether a place is the page of a work or a task: the same page, for either. */
export function isWorkOrTaskPlace(place: string): place is WorkOrTaskPlace {
  return isWorkPlace(place) || isTaskPlace(place)
}

/** The work or task whose page a place is; none for another place, or one the data lacks. */
export function workOrTaskOfPlace(place: string, facts: SiteFacts): SiteWorkOrTask | undefined {
  return [...facts.works, ...facts.tasks].find((item) => {
    return workOrTaskNameOf(item) === place
  })
}

/** The work or task of a handle; none for none, or one the data lacks. */
export function workOrTaskOfHandle(facts: SiteFacts, handle: string | undefined): SiteWorkOrTask | undefined {
  return [...facts.works, ...facts.tasks].find((item) => {
    return item.handle === handle
  })
}

/** `w-12` of a handle such as `w-12-search-index`, or of `w-12` itself, and `t-3` likewise; none for what is neither. */
export function shortWorkOrTaskName(handle: string | undefined): WorkOrTaskPlace | '' {
  // The cast holds because the pattern's group is `w-` or `t-` and a number
  return (NAME_OR_HANDLE_PATTERN.exec(handle ?? '')?.[1] ?? '') as WorkOrTaskPlace | ''
}

/** A commit's hash as the site writes it. */
export function shortSha(sha: string): string {
  return sha.slice(0, SHORT_SHA_LENGTH)
}
