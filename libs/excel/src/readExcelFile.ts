import type { ExcelCell } from './types/ExcelCell'

/**
 * Reads every worksheet of an `.xlsx` file: its rows by its name, in the order of the file, but with the names that are
 * whole numbers, as `2024`, first, as in any object. A formula is its result, a link and rich text are their text, an
 * error is `null` and text is trimmed. Every row of a worksheet is as long as its widest.
 */
export async function readExcelFile(filepath: string): Promise<Record<string, ExcelCell[][]>> {
  const { default: readXlsxFile } = await import('read-excel-file/node')
  const sheets = await readXlsxFile(filepath)
  // a chart sheet is listed too, without data
  const worksheets = sheets.filter(({ data }) => {
    return data
  })
  // fromEntries, so that a worksheet named __proto__ is a property like any other
  return Object.fromEntries(
    worksheets.map(({ sheet, data }) => {
      return [sheet, data.map(toLineFeeds)]
    })
  )
}

// Excel writes a line break as CRLF in the XML, which read-excel-file does not turn into the LF that the cell holds
function toLineFeeds(row: ExcelCell[]): ExcelCell[] {
  return row.map((cell) => {
    return typeof cell === 'string' ? cell.replaceAll('\r\n', '\n') : cell
  })
}
