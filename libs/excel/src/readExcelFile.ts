/**
 * Reads the rows of every worksheet of an `.xlsx` file, by its name. They are in the order of the file, but names that are
 * whole numbers, as `2024`, come first, as in any object. A formula is its result, a link and rich text are their text,
 * text is trimmed, and an empty cell and an error are `undefined`. Every row of a worksheet is as long as its widest.
 * Asked for the first sheet only, it gives just the rows of that one.
 */
export async function readExcelFile<O extends { returnFirstSheet?: boolean }>(
  filepath: string,
  options?: O
): Promise<
  O extends { returnFirstSheet: true }
    ? (string | number | boolean | Date | undefined)[][]
    : Record<string, (string | number | boolean | Date | undefined)[][]>
> {
  const { default: readXlsxFile } = await import('read-excel-file/node')
  const sheets = await readXlsxFile(filepath)
  // a chart sheet is listed too, without data
  const worksheets = sheets.filter(({ data }) => {
    return data
  })
  // built from entries, so that a worksheet named __proto__ is a property like
  // any other
  const result = Object.fromEntries(
    worksheets.map(({ sheet, data }) => {
      return [
        sheet,
        data.map((row) => {
          return row
            .map((cell) => {
              return typeof cell === 'string' ? cell.replaceAll('\r\n', '\n').trim() : cell
            })
            .map((cell) => {
              return cell === '' || cell === null ? undefined : cell
            })
        }),
      ]
    })
  )
  return (options?.returnFirstSheet ? Object.values(result)[0]! : result) as O extends { returnFirstSheet: true }
    ? (string | number | boolean | Date | undefined)[][]
    : Record<string, (string | number | boolean | Date | undefined)[][]>
}
