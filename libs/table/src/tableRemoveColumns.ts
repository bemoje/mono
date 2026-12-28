import { headersOf } from './internal/headersOf'

/**
 * A copy of a table without the columns of the given headers. The first row holds the headers, read as text. Every
 * column of a header is removed, and a header that is not there is no error.
 * @example
 * tableRemoveColumns([['a', 'b', 'c'], [1, 2, 3]], 'a', 'c') // => [['b'], [2]]
 */
export function tableRemoveColumns<Row extends readonly unknown[]>(
  table: readonly Row[],
  ...headers: string[]
): Row[number][][] {
  const removed = new Set(headers)
  const isRemoved = headersOf(table).map((header) => {
    return removed.has(header)
  })
  return table.map((row) => {
    // a copy first: filter skips a hole, and the cells after it would move
    return Array.from<Row[number]>(row).filter((_, column) => {
      return !isRemoved[column]
    })
  })
}
