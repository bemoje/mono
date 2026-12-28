import { tableEachToString } from './tableEachToString'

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
  const [headerRow = []] = tableEachToString(table.slice(0, 1))
  const removed = new Set(headers)
  return table.map((row) => {
    // a copy first: filter skips a hole, and the cells after it would move
    return Array.from<Row[number]>(row).filter((_, column) => {
      return column >= headerRow.length || !removed.has(headerRow[column])
    })
  })
}
