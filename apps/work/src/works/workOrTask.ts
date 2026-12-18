/**
 * What a work and a task have alike: a handle, a number, a title, a folder, and a close. Their names: ./workNames.ts;
 * where the folder is: ./workFolders.ts.
 */
import type { Task } from '../tasks/tasks'
import type { Work } from './works'

export type WorkOrTask = Work | Task

/** What an error of `requireOneOpen` calls the open ones, and says when no name is given or none is open. */
type OpenOnesWords = { readonly them: string; readonly unnamed: string; readonly none: string }

const WORK_NUMBER_PATTERN = /^(?:w-|#)?(\d+)$/
const TASK_NUMBER_PATTERN = /^t-(\d+)$/

/**
 * The works and tasks a word names: a number names a work (`7`, `w-7`, `#7`) or a task (`t-7`); else a handle, or a
 * part of a title or handle, in any case.
 */
export function namedBy<T extends WorkOrTask>(items: readonly T[], word: string): T[] {
  const asked = word.trim().toLowerCase()
  const workNumber = WORK_NUMBER_PATTERN.exec(asked)?.[1]
  const taskNumber = TASK_NUMBER_PATTERN.exec(asked)?.[1]
  if (workNumber !== undefined || taskNumber !== undefined) {
    return items.filter((item) => {
      return item.number === Number(item.kind === 'work' ? workNumber : taskNumber)
    })
  }
  const exact = items.filter((item) => {
    return item.handle === asked
  })
  if (exact.length > 0) {
    return exact
  }
  return items.filter((item) => {
    return item.handle.includes(asked) || item.title.toLowerCase().includes(asked)
  })
}

/**
 * The one open of `items` a word names; with no word, the one open there is.
 *
 * @throws {Error} When none or several are named: the message lists the open ones.
 */
export function requireOneOpen<T extends WorkOrTask>(
  items: readonly T[],
  word: string | undefined,
  words: OpenOnesWords
): T {
  const open = items.filter((item) => {
    return !item.closed
  })
  const named = word === undefined ? open : namedBy(open, word)
  const [only, ...others] = named
  if (only && others.length === 0) {
    return only
  }
  const list = open.map((item) => {
    return `${item.handle} (${item.title})`
  })
  const asked = word === undefined ? words.unnamed : `"${word}" names ${named.length} of them`
  throw new Error(list.length > 0 ? `${asked}, and the open ${words.them} are: ${list.join(', ')}` : words.none)
}
