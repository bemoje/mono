import Table from 'cli-table'
import colors from 'ansi-colors'
import { stripVTControlCharacters } from 'node:util'

/**
 * Formats a 2D array of strings as a terminal table with optional headers and styling.
 */
export function formatTableForTerminal(
  rows: readonly string[][],
  headers?: readonly string[],
  options?: { noBorders?: boolean }
): string {
  if (!rows.length || !rows[0].length) {
    return ''
  }
  const table = new Table()
  if (headers && headers.length) {
    table.push(
      headers.map((s) => {
        return colors.yellow(s)
      })
    )
  }
  for (const row of rows) {
    table.push(row)
  }
  // the table colors its borders also where color is turned off
  const text = colors.enabled === false ? stripVTControlCharacters(table.toString()) : table.toString()
  return options?.noBorders ? removeBorders(text) : text
}

function removeBorders(text: string): string {
  return text
    .replaceAll(/[─│┌┐└┘├┤┬┴┼]/g, '')
    .split('\n')
    .filter((line) => {
      // a row of empty cells still has the padding of its cells
      return stripVTControlCharacters(line) !== ''
    })
    .map((line) => {
      return line.trim()
    })
    .join('\n')
}
