import type { ExcelCell } from './types/ExcelCell'
import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import fs from 'fs-extra'
import upath from 'upath'

// write-excel-file refuses a Date without one
const DATE_FORMAT = 'yyyy-mm-dd hh:mm:ss'
// Excel shows a date that does not fit its column as a row of hash marks
const DATE_COLUMN_WIDTH = DATE_FORMAT.length + 1

// Excel does not open a file that goes past one of these
const MAX_ROWS = 1_048_576
const MAX_COLUMNS = 16_384
const MAX_TEXT_LENGTH = 32_767
// Excel keeps this name of a worksheet for itself, in any case
const RESERVED_NAME = 'history'

// what write-excel-file would leave out of a name or change in it, unannounced
const UNWRITABLE_IN_NAME = /[\p{Cc}\p{Cs}\p{Noncharacter_Code_Point}\uFFFD]/u

/**
 * Writes worksheets to an `.xlsx` file, replacing an existing one and making missing directories. Throws before anything is
 * written for no worksheets, and for a name or a value that Excel does not take. Text stays text, also when it looks like
 * a formula or a number. Excel shows a `Date` as its time in UTC.
 */
export async function writeExcelFile(
  filepath: string,
  /**
   * The rows of each worksheet by its name, written in the order of `Object.keys`: names that are whole numbers,
   * as `2024`, come first.
   */
  sheets: Readonly<Record<string, (ExcelCell | undefined)[][]>>
): Promise<void> {
  const worksheets = toWorksheets(sheets)
  const { default: writeXlsxFile } = await import('write-excel-file/node')
  // all of the content before any of it is on disk: a name that is refused
  // leaves nothing behind
  const content = await writeXlsxFile(worksheets).toBuffer()
  await replaceFile(filepath, content)
}

function toWorksheets(sheets: Readonly<Record<string, (ExcelCell | undefined)[][]>>) {
  const entries = Object.entries(sheets)
  // write-excel-file would write an empty Sheet1
  if (!entries.length) {
    throw new Error('No worksheets to write')
  }
  return entries
    .map(([name, rows]) => {
      return [
        name,
        rows.map((row) => {
          return row?.map((cell) => {
            return cell === undefined ? null : cell
          })
        }),
      ] as const
    })
    .map(([name, rows]) => {
      assertSheetName(name)
      assertRowsFit(name, rows)
      const data = fillHoles(rows)
      return { sheet: name, data, dateFormat: DATE_FORMAT, columns: toColumns(data) }
    })
}

// write-excel-file fails on a hole in a sparse array of rows
function fillHoles(rows: readonly ExcelCell[][]): ExcelCell[][] {
  return Array.from(rows, (row) => {
    return row ?? []
  })
}

function toColumns(rows: readonly ExcelCell[][]) {
  const columns: { width?: number }[] = []
  for (const row of rows) {
    row.forEach((cell, columnIndex) => {
      if (cell instanceof Date) {
        columns[columnIndex] = { width: DATE_COLUMN_WIDTH }
      }
    })
  }
  // the columns before one with a date are there too, with no settings
  return Array.from(columns, (column) => {
    return column ?? {}
  })
}

// write-excel-file refuses the other names that Excel does
function assertSheetName(name: string): void {
  // an empty one it would replace by Sheet1
  if (!name || name.toLowerCase() === RESERVED_NAME || UNWRITABLE_IN_NAME.test(name)) {
    throw new Error(`Not a name of a worksheet: ${JSON.stringify(name)}`)
  }
}

function assertRowsFit(name: string, rows: readonly ExcelCell[][]): void {
  if (rows.length > MAX_ROWS) {
    throw new RangeError(`Worksheet "${name}" has more than ${MAX_ROWS} rows`)
  }
  rows.forEach((row, rowIndex) => {
    const where = `row ${rowIndex + 1} of worksheet "${name}"`
    if (row.length > MAX_COLUMNS) {
      throw new RangeError(`More than ${MAX_COLUMNS} columns in ${where}`)
    }
    const columnIndex = row.findIndex((cell) => {
      return !isExcelValue(cell)
    })
    if (columnIndex >= 0) {
      throw new RangeError(`Excel cannot hold the value of column ${columnIndex + 1} in ${where}`)
    }
  })
}

function isExcelValue(cell: ExcelCell): boolean {
  if (typeof cell === 'number') {
    return Number.isFinite(cell)
  }
  if (typeof cell === 'string') {
    return cell.length <= MAX_TEXT_LENGTH
  }
  return !(cell instanceof Date) || Number.isFinite(cell.getTime())
}

// write-excel-file writes straight into a file, so that a write that fails
// would leave the existing one cut off
async function replaceFile(filepath: string, content: Buffer): Promise<void> {
  const dirpath = upath.dirname(filepath)
  await fs.ensureDir(dirpath)
  // not named after the file, so that it fits also where the file's name is as
  // long as a name can be
  const partialFilepath = upath.join(dirpath, `${randomUUID()}.partial`)
  try {
    await writeFile(partialFilepath, content)
    await fs.rename(partialFilepath, filepath)
  } finally {
    // there is none left once it is renamed, and what fails to clean up does
    // not hide why the write failed
    await fs.rm(partialFilepath, { force: true }).catch(ignore)
  }
}

function ignore(): void {}
