/**
 * Rows as lines of aligned columns, three spaces between them: each column as wide as its widest cell, the columns said
 * to be on the right aligned to the right, and no space after the last. No row, no line.
 */
export function renderColumns(
  rows: readonly (readonly string[])[],
  options: { indent?: string; right?: readonly number[] } = {}
): string[] {
  const { indent = '  ', right = [] } = options
  if (!rows.length) {
    return []
  }
  const widths = rows[0].map((_, column) => {
    return Math.max(
      ...rows.map((row) => {
        return row[column].length
      })
    )
  })
  return rows.map((row) => {
    return (
      indent +
      row
        .map((cell, column) => {
          if (right.includes(column)) {
            return cell.padStart(widths[column])
          }
          return column === row.length - 1 ? cell : cell.padEnd(widths[column])
        })
        .join('   ')
        .trimEnd()
    )
  })
}
