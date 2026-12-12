/** What the rows of the page are made of: values, lines, and the words used by more than one kind of row. */
import type { StatusDialog } from '../../page/statusPage'
import type { StatusLine } from '../../page/statusPage'
import type { StatusRow } from '../../page/statusPage'
import type { StatusSection } from '../../page/statusPage'
import type { StatusTone } from '../../page/statusPage'
import type { StatusValue } from '../../page/statusPage'
import type { WorkEvent } from '../../events/workEvents'
import type { WorkEventType } from '../../events/workEvents'
import { numberOfHandle } from '../../pieces/workNames'

/** How many lines a block shows of what can be long, before its button. */
export const FEW = 5

/** A text longer than this, or of more lines than one, is shown whole only in the opened row. */
const LONG_TITLE = 140

export type EventOf<Type extends WorkEventType> = Extract<WorkEvent, { type: Type }>

export type State = { word: string; tone: StatusTone }

/** A part of a row: the sections it shows, and the dialogs they open. */
export type RowPart = { readonly sections: readonly StatusSection[]; readonly dialogs: readonly StatusDialog[] }

export const NO_PART: RowPart = { sections: [], dialogs: [] }

export function text(words: string): StatusValue[] {
  return words ? [{ text: words }] : []
}

export function line(key: string, value: readonly StatusValue[]): StatusLine {
  return { key: text(key), value }
}

/** A line of Markdown under a key, or none when there is nothing to say. */
export function said(key: string, value: string | undefined): StatusLine[] {
  return value ? [line(key, [{ md: value }])] : []
}

export const WHO_RECORDED: Readonly<Record<WorkEvent['by'], string>> = {
  lead: 'Claude (the lead)',
  agent: 'an agent',
  hook: 'a hook',
  owner: 'you',
}

/** The newest of some times, as ISO texts of one shape. At least one is given. */
export function newest(...times: (string | undefined)[]): string {
  return times
    .filter((time) => {
      return time !== undefined
    })
    .reduce((a, b) => {
      return b > a ? b : a
    })
}

export function plural(n: number, one: string): string {
  return `${n} ${one}${n === 1 ? '' : 's'}`
}

/** How many there are, and that only the newest few are shown when there are more. */
export function sumOfNewest(count: number): string {
  return count > FEW ? `${count}, the newest ${FEW}` : String(count)
}

/** A text as a row's title: the whole of it, and its Markdown for the opened row when it is long or has any. */
export function titled(words: string): Pick<StatusRow, 'title' | 'full'> {
  const isLong = words.length > LONG_TITLE || words.includes('\n')
  const hasMarkdown = /[`*_[#]/.test(words)
  return {
    // Plain words: the marks of code and of bold are for the opened row
    title: words
      .replaceAll(/`|\*\*/g, '')
      .replaceAll(/\s+/g, ' ')
      .trim(),
    ...(isLong || hasMarkdown ? { full: { md: words } } : {}),
  }
}

/** A law as it is cited. Never written whole in a tracked file: the citations of every tracked file are checked. */
export function cited(law: number): string {
  return ['LAW', law].join('-')
}

/** A piece's short name, by its handle: `w-7`. */
export function shortName(handle: string): string {
  const number = numberOfHandle(handle)
  return number === undefined ? handle : `w-${number}`
}

/** The piece an event names, as a cell: its short name, a jump to its row. */
export function workOf(work: string | undefined): StatusValue[] {
  return work ? [{ ref: work, label: shortName(work) }] : []
}

export const byNewestNews = (a: StatusRow, b: StatusRow) => {
  return (b.newsAt ?? '').localeCompare(a.newsAt ?? '')
}
