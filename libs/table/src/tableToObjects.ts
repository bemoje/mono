/**
 * An object for each row, by the headers. With no `headers`, the first row holds them, as in what `objectsToTable`
 * gives. A header is always an own key, `__proto__` too, and of equal headers the last wins.
 * @throws for a row with more or fewer cells than there are headers
 * @example
 * tableToObjects([['a', 'b'], [1, 2]]) // => [{ a: 1, b: 2 }]
 */
export function tableToObjects<Row extends readonly unknown[]>(
  rows: readonly Row[],
  options: { headers?: readonly string[]; ignoreHeaders?: Iterable<string> } = {}
): Record<string, Row[number]>[] {
  const { headers = readHeaders(rows[0] ?? []) } = options
  const ignored = new Set(options.ignoreHeaders)
  const firstRow = options.headers ? 0 : 1
  return rows.slice(firstRow).map((row, index) => {
    if (row.length !== headers.length) {
      throw new Error(`Row ${firstRow + index} has ${row.length} cells, but there are ${headers.length} headers.`)
    }
    const entries = headers.map((header, column): [string, Row[number]] => {
      return [header, row[column]]
    })
    return Object.fromEntries(
      entries.filter(([header]) => {
        return !ignored.has(header)
      })
    )
  })
}

function readHeaders(row: readonly unknown[]): string[] {
  return row.map((cell) => {
    return String(cell ?? '')
  })
}
