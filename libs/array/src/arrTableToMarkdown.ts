/**
 * Converts a 2D table to a markdown table string.
 * A `|` in a cell is written `\|` and a line break `<br>`, as GitHub reads them.
 */
export function arrTableToMarkdown(table: string[][]): string {
  if (
    table.length === 0 ||
    table[0].length === 0 ||
    table.some((row) => {
      return row.length !== table[0].length
    })
  ) {
    throw new Error('Invalid table: all rows must have the same number of columns and cannot be empty')
  }

  const rows = table.map((row) => {
    return row.map(toMarkdownCell)
  })

  const columnLengths = rows[0].map((_, columnIndex) => {
    // at least one, as a separator cell needs a dash
    return rows.reduce((length, row) => {
      return Math.max(length, row[columnIndex].length)
    }, 1)
  })

  const padCell = (cell: string, index: number) => {
    return cell.padEnd(columnLengths[index], ' ')
  }

  let md = ''

  md += `| ${rows[0].map(padCell).join(' | ')} |\n`
  md += `| ${columnLengths
    .map((length) => {
      return '-'.repeat(length)
    })
    .join(' | ')} |\n`

  for (let i = 1; i < rows.length; i++) {
    md += `| ${rows[i].map(padCell).join(' | ')} |\n`
  }

  return md.trim()
}

function toMarkdownCell(cell: string): string {
  return cell.replaceAll('|', '\\|').replaceAll(/\r\n?|\n/g, '<br>')
}
