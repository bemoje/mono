/**
 * A copy of a table with the text of each cell, `''` for `null` and `undefined`.
 */
export function tableEachToString(table: readonly (readonly unknown[])[]): string[][] {
  return table.map((row) => {
    // not map: it leaves a hole as it is
    return Array.from(row, (cell) => {
      return String(cell ?? '')
    })
  })
}
