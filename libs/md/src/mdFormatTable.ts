/**
 * Writes rows as a Markdown table, the first row as the header, the columns padded to one width. A `|` in a cell is
 * written `\|` and a line break `<br>`, as GitHub reads them, so that it can be parsed back.
 * @throws when there is no row or no column, or the rows are not of one length
 */
export function mdFormatTable(table: readonly (readonly string[])[]): string {
  const columnCount = table[0]?.length ?? 0
  const isRectangular = table.every((row) => {
    return row.length === columnCount
  })
  if (columnCount === 0 || !isRectangular) {
    throw new Error('Invalid table: all rows must have the same number of columns and cannot be empty.')
  }

  const [header, ...body] = table.map((row) => {
    return row.map(toMarkdownCell)
  })
  const widths = header.map((_, column) => {
    return columnWidth([header, ...body], column)
  })
  const separator = widths.map((width) => {
    return '-'.repeat(width)
  })
  return [header, separator, ...body]
    .map((row) => {
      return formatRow(row, widths)
    })
    .join('\n')
}

function toMarkdownCell(cell: string): string {
  return cell.replaceAll('|', '\\|').replaceAll(/\r\n?|\n/g, '<br>')
}

function columnWidth(rows: readonly (readonly string[])[], column: number): number {
  // at least one, as a separator cell needs a dash
  return rows.reduce((width, row) => {
    return Math.max(width, row[column].length)
  }, 1)
}

function formatRow(row: readonly string[], widths: readonly number[]): string {
  const cells = row.map((cell, column) => {
    return cell.padEnd(widths[column], ' ')
  })
  return `| ${cells.join(' | ')} |`
}
