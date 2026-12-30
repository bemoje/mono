import { STATE_DIRECTORY } from '../stateDirectory'
import { localDayOf } from '../events/localDayOf'

/** What a work's spec is named in its directory. */
export const SPEC_FILE_NAME = 'spec.md'

// Of a title's part of a handle: paths stay short on Windows
const HANDLE_TITLE_MAX_LENGTH = 30

const SLUG_PATTERN = '[1-9][0-9]*-[a-z0-9]+(?:-[a-z0-9]+)*'
const WORK_HANDLE_PATTERN = `w-${SLUG_PATTERN}`
const TASK_HANDLE_PATTERN = `t-${SLUG_PATTERN}`
const QUEUED_HANDLE_PATTERN = `b-${SLUG_PATTERN}`
const WORK_LINE_PATTERN = new RegExp(
  String.raw`^Work:[ \t]*(${WORK_HANDLE_PATTERN})(?:\.([a-z0-9-]+))?[ \t]*\r?$`,
  'm'
)
const TASK_LINE_PATTERN = new RegExp(String.raw`^Task:[ \t]*(${TASK_HANDLE_PATTERN})[ \t]*\r?$`, 'm')

// The letters with no form without an accent to fall back on, in a-z
const WRITTEN_IN_ASCII: Readonly<Record<string, string>> = { æ: 'ae', ø: 'oe', ß: 'ss' }

/**
 * A title as the words of a name: lower-case letters and digits with hyphens between, whole words up to a short length.
 */
export function titleSlug(title: string): string {
  const words = title
    .toLowerCase()
    .replaceAll(/[æøß]/g, (letter) => {
      return WRITTEN_IN_ASCII[letter] ?? letter
    })
    .normalize('NFKD')
    .replaceAll(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  let slug = ''
  for (const word of words) {
    const next = slug ? `${slug}-${word}` : word
    if (next.length > HANDLE_TITLE_MAX_LENGTH) {
      return slug || word.slice(0, HANDLE_TITLE_MAX_LENGTH)
    }
    slug = next
  }
  return slug
}

/**
 * `w-7-laws`: the number, then the title as the words of a name.
 *
 * @throws When the number is not one, or the title leaves nothing to name the work by.
 */
export function workHandle(number: number, title: string): string {
  return handleOf('w', { number, title })
}

/**
 * `t-7-fix-the-link`: the number, then the title as the words of a name.
 *
 * @throws When the number is not one, or the title leaves nothing to name the task by.
 */
export function taskHandle(number: number, title: string): string {
  return handleOf('t', { number, title })
}

/**
 * `b-7-new-command`, b for backlog: the number, then the title as the words of a name.
 *
 * @throws When the number is not one, or the title leaves nothing to name the item by.
 */
export function queuedHandle(number: number, title: string): string {
  return handleOf('b', { number, title })
}

const NAMED_BY_PREFIX = { w: 'work', t: 'task', b: 'queued item' } as const

function handleOf(
  prefix: keyof typeof NAMED_BY_PREFIX,
  named: { readonly number: number; readonly title: string }
): string {
  const { number, title } = named
  const what = NAMED_BY_PREFIX[prefix]
  if (!Number.isInteger(number) || number < 1) {
    throw new Error(`${number} is not the number of a ${what}`)
  }
  const slug = titleSlug(title)
  if (!slug) {
    throw new Error(`the title "${title}" has no letter or digit to name the ${what} by`)
  }
  return `${prefix}-${number}-${slug}`
}

/** The number of a work's handle (`w-7-laws`: 7), or none when it is not one. */
export function numberOfHandle(handle: string): number | undefined {
  return numberOfHandleLike(handle, WORK_HANDLE_PATTERN)
}

/** The number of a task's handle (`t-7-fix`: 7), or none when it is not one. */
export function numberOfTaskHandle(handle: string): number | undefined {
  return numberOfHandleLike(handle, TASK_HANDLE_PATTERN)
}

/** The number of a queued item's handle (`b-7-new-command`: 7), or none when it is not one. */
export function numberOfQueuedHandle(handle: string): number | undefined {
  return numberOfHandleLike(handle, QUEUED_HANDLE_PATTERN)
}

function numberOfHandleLike(handle: string, pattern: string): number | undefined {
  return new RegExp(`^${pattern}$`).test(handle) ? Number(handle.split('-')[1]) : undefined
}

/** The directory in the state directory named by the local date of `openedAt` (ISO), then the handle: 2026-12-12-w-7-laws. */
export function directoryOfHandle(openedAt: string, handle: string): string {
  return `${STATE_DIRECTORY}/${localDayOf(new Date(openedAt))}-${handle}`
}

/** What a line `Work: w-7-laws.subtask-2` of a brief or of a commit's message names, or nothing. The role is optional. */
export function workLineOf(text: string): { handle: string; role?: string } | undefined {
  const match = WORK_LINE_PATTERN.exec(text)
  if (!match) {
    return undefined
  }
  // The first group is the handle: the line matched
  return { handle: match[1]!, ...(match[2] ? { role: match[2] } : {}) }
}

/** The handle a line `Task: t-7-fix` of a brief or of a commit's message names, or nothing. */
export function taskLineOf(text: string): string | undefined {
  return TASK_LINE_PATTERN.exec(text)?.[1]
}

/**
 * A file name of the time, then the name, with anything but letters, digits, dots, underscores and hyphens made a
 * hyphen.
 */
export function timestampedFileName(
  name: string,
  /** Milliseconds since 1970. */
  now: number
): string {
  return `${Math.floor(now)}-${name.replaceAll(/[^A-Za-z0-9._-]/g, '-')}`
}
