/**
 * A copy of a table with the text of each cell, `''` for `null` and `undefined`.
 * @example
 * tableEachToString([[1, null], [true, 'a']]) // => [['1', ''], ['true', 'a']]
 */
export function tableEachToString(table: readonly (readonly unknown[])[]): string[][] {
  return table.map((row) => {
    // not map: it leaves a hole as it is
    return Array.from(row, (cell) => {
      return String(cell ?? '')
    })
  })
}
