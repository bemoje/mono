/** The rows a tab shows, in the groups it shows them under. */
import type { Looking } from './rowSearch'
import type { SiteRow } from '../../../src/page/statusPage'
import type { StatusColumn } from '../../../src/page/statusPage'
import type { StatusTabSpec } from '../../../src/page/statusPage'
import { dayKey } from './ages'
import { dayLabel } from './ages'
import { isFolded } from './rowSearch'
import { tabCount } from './rowSearch'
import { wordsOf } from './rowSearch'

export type ListedGroup = {
  readonly id: string
  readonly label: string
  readonly note?: string
  readonly empty?: string
  readonly jump?: string
  /** Its rows can be hidden. */
  readonly isFoldable: boolean
  readonly isFolded: boolean
  readonly rows: readonly SiteRow[]
}

/** The tab where what was searched for is also found: its name and how many. */
export type FoundElsewhere = { readonly id: string; readonly label: string; readonly count: number }

/** The timeline's groups are its days, made from each row's time. */
function daysOf(rows: readonly SiteRow[], now: number): ListedGroup[] {
  const days = new Map<string, SiteRow[]>()
  for (const row of rows) {
    const key = dayKey(row.newsAt ?? '')
    days.set(key, [...(days.get(key) ?? []), row])
  }
  return [...days].map(([key, own]) => {
    return {
      id: key,
      label: dayLabel(now, own[0]?.newsAt ?? ''),
      isFoldable: false,
      isFolded: false,
      rows: own,
    }
  })
}

/** The groups of a tab with their rows (`listed`: the rows it shows). A group with no rows stays when it says what it is empty of, unless a search is on or its category is hidden. */
export function groupsOf(
  listed: readonly SiteRow[],
  spec: StatusTabSpec,
  looking: Looking,
  now: number
): ListedGroup[] {
  if (spec.id === 'timeline') {
    return daysOf(listed, now)
  }
  const isSearching = wordsOf(looking.q).length > 0
  return spec.groups
    .map((group): ListedGroup => {
      return {
        id: group.id,
        label: group.label,
        ...(group.note ? { note: group.note } : {}),
        ...(group.empty ? { empty: group.empty } : {}),
        ...(group.jump ? { jump: group.jump } : {}),
        isFoldable: Boolean(group.folded),
        isFolded: isFolded(group, spec.id, looking),
        rows: listed.filter((row) => {
          return row.group === group.id
        }),
      }
    })
    .filter((group) => {
      return (
        group.rows.length > 0 || (group.empty && !isSearching && (!spec.chips || looking.cats.includes(group.id)))
      )
    })
}

/** The other tabs that hold what is searched for. */
export function foundElsewhere(
  rows: readonly SiteRow[],
  tabs: readonly StatusTabSpec[],
  spec: StatusTabSpec,
  looking: Looking
): FoundElsewhere[] {
  if (wordsOf(looking.q).length === 0) {
    return []
  }
  return tabs
    .filter((tab) => {
      return tab.id !== spec.id
    })
    .map((tab) => {
      return { id: tab.id, label: tab.label, count: tabCount(rows, tab, looking) ?? 0 }
    })
    .filter((found) => {
      return found.count > 0
    })
}

/** What a tab with no rows says. */
export function emptyText(spec: StatusTabSpec, looking: Looking, hasElsewhere: boolean): string {
  if (wordsOf(looking.q).length > 0) {
    return `Nothing on this tab matches.${hasElsewhere ? ' Found on:' : ''}`
  }
  if (spec.chips) {
    return 'Every kind is hidden: choose one above.'
  }
  return { open: 'Nothing here is open.', done: 'Nothing here is done.', all: 'Nothing here.' }[looking.show]
}

/** The columns of a tab that fit a window of this width. */
export function columnsOf(spec: StatusTabSpec, width: number): StatusColumn[] {
  return spec.columns.filter((column) => {
    return !column.hideBelow || width >= column.hideBelow
  })
}

const CHEVRON_WIDTH = '16px'
const MOST_TITLE_WIDTH = 'minmax(0,760px)'

/** The `grid-template-columns` of the columns: a room for the chevron first, and the title column that grows stops at 760px. */
export function gridOf(columns: readonly StatusColumn[]): string {
  const widths = columns.map((column) => {
    return column.width === '1fr' ? MOST_TITLE_WIDTH : column.width
  })
  return [CHEVRON_WIDTH, ...widths].join(' ')
}
