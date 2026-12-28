import { tableEachToString } from './tableEachToString'

/**
 * The CSV text of a table: a line for each row, `null` and `undefined` as an empty cell. A cell that holds the delimiter,
 * a quote or a line break is quoted, and its quotes are doubled, so that a CSV reader gives the text of each cell back.
 *
 * A byte order mark is not written. Excel needs one to read letters as `æ`: `'\uFEFF' + tableToCsv(table)`. For the same
 * reason one that the first cell starts with is left as it is, and a CSV reader takes it for that of the file.
 * @throws for a delimiter that is not one character, or is a quote or a line break
 * @example
 * tableToCsv([['name', 'note'], ['Ann', 'a;b']]) // => 'name;note\nAnn;"a;b"'
 */
export function tableToCsv(table: readonly (readonly unknown[])[], delimiter = ';'): string {
  if (delimiter.length !== 1 || QUOTE_OR_LINE_BREAK.test(delimiter)) {
    throw new Error(
      `The delimiter must be one character, no quote or line break, got ${JSON.stringify(delimiter)}.`
    )
  }
  return tableEachToString(table)
    .map((row) => {
      return csvLineOf(row, delimiter)
    })
    .join('\n')
}

const QUOTE_OR_LINE_BREAK = /["\r\n]/

function csvLineOf(row: readonly string[], delimiter: string): string {
  // a line with nothing on it is a row with no cells
  const isBlank = row.length === 1 && row[0] === ''
  return isBlank
    ? '""'
    : row
        .map((text) => {
          return csvCellOf(text, delimiter)
        })
        .join(delimiter)
}

function csvCellOf(text: string, delimiter: string): string {
  const isQuoted = text.includes(delimiter) || QUOTE_OR_LINE_BREAK.test(text)
  return isQuoted ? `"${text.replaceAll('"', '""')}"` : text
}
