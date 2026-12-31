import type { ReportRow } from '../../../src/server/siteReports'

/** How a report's table is shown: the words it is filtered by, and the column it is sorted by. */
export type TableView = {
  words: string
  sort?: { readonly column: string; readonly isDescending: boolean }
}

// Made once: a comparison that makes its own takes twenty times as long
const collator = new Intl.Collator(undefined, { numeric: true })

type Cell = ReportRow[string] | undefined

/** A cell as the table says it: nothing where there is nothing to say; a percentage is of a fraction of one. */
export function cellText(value: Cell, { isPercent = false }: { isPercent?: boolean } = {}): string {
  if (isPercent && typeof value === 'number') {
    return `${(value * 100).toFixed(1)}%`
  }
  if (typeof value === 'boolean') {
    return value ? 'yes' : 'no'
  }
  return String(value ?? '')
}

/** Whether a cell holds a word that no line holds, as a long list in braces. */
export function hasLongWord(value: Cell): boolean {
  return /\S{80}/.test(cellText(value))
}

/** The rows that hold the words in one of their columns, in the order of the sort, as given without one. */
export function rowsInView(
  rows: readonly ReportRow[],
  columns: readonly string[],
  view: TableView | undefined,
  percents: readonly string[] = []
): readonly ReportRow[] {
  const needle = view?.words.trim().toLowerCase() ?? ''
  const found = needle
    ? rows.filter((row) => {
        return columns.some((column) => {
          return cellText(row[column], { isPercent: percents.includes(column) })
            .toLowerCase()
            .includes(needle)
        })
      })
    : rows
  const sort = view?.sort
  if (!sort) {
    return found
  }
  const direction = sort.isDescending ? -1 : 1
  return found.toSorted((a, b) => {
    return direction * compareCells(a[sort.column], b[sort.column])
  })
}

// Numbers by their size, texts by their words, a number in them by its size
function compareCells(a: Cell, b: Cell): number {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b
  }
  return collator.compare(cellText(a), cellText(b))
}
