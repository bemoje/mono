import type { QueuedItem } from '../queue/queuedItems'
import type { Task } from '../tasks/tasks'
import type { Work } from './works'

/** A work or a task, which have alike a handle, a number, a title, a directory and a close. */
export type WorkOrTask = Work | Task

// What a word may name
type NamedItem = WorkOrTask | QueuedItem

// What an error calls the open ones, and says when no name is given or none is
// open
type OpenOnesWords = { readonly them: string; readonly unnamed: string; readonly none: string }

// A bare number, or one after #, names a work
const NUMBER_NAME_PATTERN = /^(?:([wtb])-|#)?(\d+)$/
const KIND_OF_PREFIX: Readonly<Record<string, NamedItem['kind']>> = { w: 'work', t: 'task', b: 'queued' }

/**
 * The items a word names: a number names a work (`7`, `w-7`, `#7`), a task (`t-7`) or a queued item (`b-7`); else a
 * handle, or a part of a title or handle, in any case.
 */
export function namedBy<T extends NamedItem>(items: readonly T[], word: string): T[] {
  const asked = word.trim().toLowerCase()
  const [, prefix = 'w', number] = NUMBER_NAME_PATTERN.exec(asked) ?? []
  if (number !== undefined) {
    return items.filter((item) => {
      return item.kind === KIND_OF_PREFIX[prefix] && item.number === Number(number)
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
 * @throws When none or several are named: the message lists the open ones.
 */
export function requireOneOpen<T extends NamedItem>(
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
