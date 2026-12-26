import { splitLines } from './internal/splitLines'

// as GitHub reads it, a pipe behind a backslash is text of its cell
const CELL_DELIMITER = /(?<!\\)\|/
const OUTER_PIPES = /^\||(?<!\\)\|$/g
const SEPARATOR_CELL = /^:?-+:?$/
// dashes alone underline a heading, not the header of a table
const HEADING_UNDERLINE = /^-+$/

/**
 * Parses a Markdown table into its rows, the header first. As on GitHub, each row gets as many cells as the header.
 * @throws when a text that is not empty has no separator row below its header
 */
export function mdParseTable(markdown: string): string[][] {
  const lines = splitLines(markdown)
    .map((line) => {
      return line.trim()
    })
    .filter(Boolean)
  if (lines.length === 0) {
    return []
  }
  const [headerLine, separatorLine = '', ...bodyLines] = lines
  const header = splitRow(headerLine)
  if (!isSeparatorRow(separatorLine, header.length)) {
    throw new Error('Could not parse the markdown table.')
  }
  const body = bodyLines.map((line) => {
    const cells = splitRow(line)
    return header.map((_, column) => {
      return cells[column] ?? ''
    })
  })
  return [header, ...body]
}

function splitRow(line: string): string[] {
  return line
    .replaceAll(OUTER_PIPES, '')
    .split(CELL_DELIMITER)
    .map((cell) => {
      return cell.replaceAll('\\|', '|').trim()
    })
}

function isSeparatorRow(line: string, columnCount: number): boolean {
  const cells = splitRow(line)
  const isDelimiterRow = cells.every((cell) => {
    return SEPARATOR_CELL.test(cell)
  })
  return isDelimiterRow && cells.length === columnCount && !HEADING_UNDERLINE.test(line)
}
