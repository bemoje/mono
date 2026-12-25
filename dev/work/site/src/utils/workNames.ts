/**
 * The names of a work or a task as the site writes them: `w-12`, `t-3`, made of its number; read back from its name or
 * from its handle (`w-12-search-index`). And a commit's short sha.
 */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import { SHORT_SHA_LENGTH } from '../../../src/works/commits'

/** A work's name: `w-12`. */
export type WorkName = `w-${number}`

/** A task's name: `t-3`. */
export type TaskName = `t-${number}`

/** The name of a work or a task. */
export type WorkOrTaskName = WorkName | TaskName

/** A work's name: `w-` and a number of at most six digits. */
const WORK_NAME_PATTERN = /^w-[1-9]\d{0,5}$/
/** A task's name: `t-` and a number of at most six digits. */
const TASK_NAME_PATTERN = /^t-[1-9]\d{0,5}$/
/** A name, or a handle: the name and the words of its title (as `src/works/workNames.ts` makes it). */
const NAME_OR_HANDLE_PATTERN = /^([wt]-[1-9]\d*)(?:-[a-z0-9]+)*$/

/** The name of a work or a task: `w-12`, `t-3`. */
export function workOrTaskNameOf(item: Pick<SiteWorkOrTask, 'kind' | 'number'>): WorkOrTaskName {
  return item.kind === 'task' ? taskNameOf(item) : `w-${item.number}`
}

/** The name of a task: `t-3`. */
function taskNameOf(task: Pick<SiteWorkOrTask, 'number'>): TaskName {
  return `t-${task.number}`
}

/** Whether a text is a work's name. */
export function isWorkName(text: string): text is WorkName {
  return WORK_NAME_PATTERN.test(text)
}

/** Whether a text is a task's name. */
export function isTaskName(text: string): text is TaskName {
  return TASK_NAME_PATTERN.test(text)
}

/** The work or task of a name; none for what is no name, or one the data lacks. */
export function workOrTaskOfName(name: string, facts: SiteFacts): SiteWorkOrTask | undefined {
  return [...facts.works, ...facts.tasks].find((item) => {
    return workOrTaskNameOf(item) === name
  })
}

/** The work or task of a handle; none for none, or one the data lacks. */
export function workOrTaskOfHandle(facts: SiteFacts, handle: string | undefined): SiteWorkOrTask | undefined {
  return [...facts.works, ...facts.tasks].find((item) => {
    return item.handle === handle
  })
}

/** `w-12` of a handle such as `w-12-search-index`, or of `w-12` itself, and `t-3` likewise; none for what is neither. */
export function shortWorkOrTaskName(handle: string | undefined): WorkOrTaskName | '' {
  // The cast holds because the pattern's group is `w-` or `t-` and a number
  return (NAME_OR_HANDLE_PATTERN.exec(handle ?? '')?.[1] ?? '') as WorkOrTaskName | ''
}

/** A commit's hash as the site writes it. */
export function shortSha(sha: string): string {
  return sha.slice(0, SHORT_SHA_LENGTH)
}
