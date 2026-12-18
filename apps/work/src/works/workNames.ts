/**
 * Every name of a work or a task, built from its number by one syntax:
 *
 *     handle          w-7-laws, t-7-fix-the-link      w- of a work, t- of a task, the number, what titleSlug makes of the title
 *     its folder      .work/2026-12-12-w-7-laws/     the local date it was opened, then the handle
 *     a brief's line  Work: w-7-laws.subtask-2       a work's handle, and the agent's role when it has one
 *                     Task: t-7-fix-the-link         a task's handle
 *     a commit's line Work: w-7-laws, Task: t-7-fix-the-link
 *     a file in it    1795109614310-notes.md         the milliseconds since 1970 at its making, then its name
 *
 * Nobody types a name by hand: the commands and the hooks build them here, and read them back here.
 */
import { STATE_FOLDER } from '../stateFolder'

/** What a work's spec is named in its folder. */
export const SPEC_FILE_NAME = 'spec.md'

/** The longest a title's part of a handle is: paths stay short on Windows. */
const HANDLE_TITLE_MAX_LENGTH = 30

const SLUG_PATTERN = '[1-9][0-9]*-[a-z0-9]+(?:-[a-z0-9]+)*'
const WORK_HANDLE_PATTERN = `w-${SLUG_PATTERN}`
const TASK_HANDLE_PATTERN = `t-${SLUG_PATTERN}`
const WORK_LINE_PATTERN = new RegExp(
  String.raw`^Work:[ \t]*(${WORK_HANDLE_PATTERN})(?:\.([a-z0-9-]+))?[ \t]*\r?$`,
  'm'
)
const TASK_LINE_PATTERN = new RegExp(String.raw`^Task:[ \t]*(${TASK_HANDLE_PATTERN})[ \t]*\r?$`, 'm')

/** The letters that have no form without an accent to fall back on, as they are written in a-z. */
const WRITTEN_IN_ASCII: Readonly<Record<string, string>> = { æ: 'ae', ø: 'oe', ß: 'ss' }

/** A title as the words of a name: lower-case letters and digits with hyphens between, whole words up to `HANDLE_TITLE_MAX_LENGTH`. */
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
 * `w-7-laws`: the number, then what `titleSlug` makes of the title.
 *
 * @throws {Error} When the number is not one, or the title leaves nothing to name the work by.
 */
export function workHandle(number: number, title: string): string {
  return handleOf('w', { number, title })
}

/**
 * `t-7-fix-the-link`: the number, then what `titleSlug` makes of the title.
 *
 * @throws {Error} When the number is not one, or the title leaves nothing to name the task by.
 */
export function taskHandle(number: number, title: string): string {
  return handleOf('t', { number, title })
}

function handleOf(prefix: 'w' | 't', named: { readonly number: number; readonly title: string }): string {
  const { number, title } = named
  const what = prefix === 'w' ? 'work' : 'task'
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

function numberOfHandleLike(handle: string, pattern: string): number | undefined {
  return new RegExp(`^${pattern}$`).test(handle) ? Number(handle.split('-')[1]) : undefined
}

/** `.work/2026-12-12-w-7-laws`: the local date of `openedAt` (ISO), then the handle of the work or task. */
export function folderOfHandle(openedAt: string, handle: string): string {
  const at = new Date(openedAt)
  const twoDigits = (n: number) => {
    return String(n).padStart(2, '0')
  }
  const date = `${at.getFullYear()}-${twoDigits(at.getMonth() + 1)}-${twoDigits(at.getDate())}`
  return `${STATE_FOLDER}/${date}-${handle}`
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
 * `1795109614310-review-notes.md`: the time, then the name with anything but letters, digits, `.`, `_` and `-` made a
 * hyphen.
 *
 * @param now - Milliseconds since 1970.
 */
export function timestampedFileName(name: string, now: number): string {
  return `${Math.floor(now)}-${name.replaceAll(/[^A-Za-z0-9._-]/g, '-')}`
}
