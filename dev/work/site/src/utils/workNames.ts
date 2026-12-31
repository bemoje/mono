import { SHORT_SHA_LENGTH } from '../../../src/works/commits'

const WORK_OR_TASK_NAME_PATTERN = /^[wt]-[1-9]\d{0,5}$/
// A name, or a handle: the name and the words of its title.
const NAME_OR_HANDLE_PATTERN = /^([wt]-[1-9]\d*)(?:-[a-z0-9]+)*$/

/** Whether a text is the name of a work or a task: `w-12`, `t-3`. */
export function isWorkOrTaskName(text: string): boolean {
  return WORK_OR_TASK_NAME_PATTERN.test(text)
}

/** `w-12` of a handle such as `w-12-search-index`, or of `w-12` itself, and `t-3` likewise; none for what is neither. */
export function shortWorkOrTaskName(handle: string | undefined): string {
  return NAME_OR_HANDLE_PATTERN.exec(handle ?? '')?.[1] ?? ''
}

/** A commit's hash as the site writes it. */
export function shortSha(sha: string): string {
  return sha.slice(0, SHORT_SHA_LENGTH)
}
