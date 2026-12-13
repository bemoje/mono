/**
 * Every name of a piece of work, built from its number by one syntax:
 *
 *     handle          w-7-laws                       the number, then what titleSlug makes of the title
 *     its folder      .work/2026-12-12-w-7-laws/     the local date it was opened, then the handle
 *     a brief's line  Work: w-7-laws.reviewer        the handle, and the agent's role when it has one
 *     a commit's line Work: w-7-laws
 *     a file in it    1795109614310-notes.md         the milliseconds since 1970 at its making, then its name
 *
 * Nobody types a name by hand: the commands and the hooks build them here, and read them back here.
 */
import { WORK_FOLDER } from '../workFolder'

/** The longest a title's part of a handle is: paths stay short on Windows. */
const HANDLE_TITLE_MAX_LENGTH = 30

const HANDLE_PATTERN = 'w-[1-9][0-9]*-[a-z0-9]+(?:-[a-z0-9]+)*'
const WORK_LINE_PATTERN = new RegExp(String.raw`^Work:[ \t]*(${HANDLE_PATTERN})(?:\.([a-z0-9-]+))?[ \t]*\r?$`, 'm')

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
    .replaceAll(/[\u0300-\u036F]/g, '')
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
export function pieceHandle(number: number, title: string): string {
  if (!Number.isInteger(number) || number < 1) {
    throw new Error(`${number} is not the number of a piece of work`)
  }
  const slug = titleSlug(title)
  if (!slug) {
    throw new Error(`the title "${title}" has no letter or digit to name the work by`)
  }
  return `w-${number}-${slug}`
}

/** The number of a handle (`w-7-laws`: 7), or none when it is not one. */
export function numberOfHandle(handle: string): number | undefined {
  return new RegExp(`^${HANDLE_PATTERN}$`).test(handle) ? Number(handle.split('-')[1]) : undefined
}

/** `.work/2026-12-12-w-7-laws`: the local date of `openedAt` (ISO), then the handle. */
export function pieceFolder(openedAt: string, handle: string): string {
  const at = new Date(openedAt)
  const twoDigits = (n: number) => {
    return String(n).padStart(2, '0')
  }
  const date = `${at.getFullYear()}-${twoDigits(at.getMonth() + 1)}-${twoDigits(at.getDate())}`
  return `${WORK_FOLDER}/${date}-${handle}`
}

/** What a line `Work: w-7-laws.reviewer` of a brief or of a commit's message names, or nothing. The role is optional. */
export function workLineOf(text: string): { handle: string; role?: string } | undefined {
  const match = WORK_LINE_PATTERN.exec(text)
  if (!match) {
    return undefined
  }
  // The first group is the handle: the line matched
  return { handle: match[1]!, ...(match[2] ? { role: match[2] } : {}) }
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
