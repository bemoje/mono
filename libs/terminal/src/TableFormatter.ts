import type { FormatTableColors } from './types/FormatTableColors'
import type { FormatTableOptions } from './types/FormatTableOptions'
import { NumberFormatter } from '@bemoje/number/NumberFormatter'
import type { CellValue } from './internal/CellValue'
import colors from 'ansi-colors'
import { lazyProp } from '@bemoje/decorators/lazyProp'

/**
 * Formats a 2D array representing a table.
 */
export class TableFormatter {
  static readonly defaults: FormatTableOptionsMerged = {
    columnSeparator: ' | ',
    headerRowSeparator: '-',
    grayOutRow: undefined,
    color: {
      separator: colors.dim.gray,
      columnHeader: colors.cyan,
      rowHeader: (s: string) => {
        return s
      },
      string: colors.green,
      positiveNumber: colors.yellow,
      negativeNumber: colors.yellow,
      booleanTrue: colors.magenta,
      booleanFalse: colors.magenta,
    },
  }

  readonly table: (CellValue | CellValue[])[][]
  readonly options: FormatTableOptionsMerged

  constructor(table: (CellValue | CellValue[])[][], options?: FormatTableOptions) {
    this.table = table
    this.options = this.handleOptions(options)
  }

  @lazyProp
  get numberColumnPrecisions(): (number | undefined)[] {
    return this.table.reduce((acc: (number | undefined)[], row) => {
      return row.map((cell, c) => {
        if (typeof cell !== 'number') {
          return
        }
        if (Number.isInteger(cell)) {
          return 0
        }
        const digits = cell.toString().split('.')[1].length
        return Math.max(acc[c] || 0, digits)
      })
    }, []) as (number | undefined)[]
  }

  @lazyProp
  get stringsTable(): string[][] {
    return this.table.map((row) => {
      return row.map((cell, c) => {
        return this.cellToString(cell, c)
      })
    })
  }

  @lazyProp
  get columnWidths(): number[] {
    return this.stringsTable.reduce((acc: number[], row) => {
      return row.map((cell, c) => {
        return Math.max(acc[c] || 0, cell.length)
      })
    }, [] as number[])
  }

  @lazyProp
  get tableWidth(): number {
    const separatorsWidth = (this.columnWidths.length - 1) * this.options.columnSeparator.length
    const columnsWidth = this.columnWidths.reduce((acc, width) => {
      return acc + width
    }, 0)
    return columnsWidth + separatorsWidth
  }

  @lazyProp
  get columnSeparatorFormatted(): string {
    return this.options.color.separator(this.options.columnSeparator)
  }

  @lazyProp
  get headerRowSeparatorLineFormatted(): string {
    return this.options.color.separator(''.padEnd(this.tableWidth, this.options.headerRowSeparator))
  }

  @lazyProp
  get formattedRows(): string[][] {
    const result = this.stringsTable.map((row, r) => {
      return row.map((cell, c) => {
        return this.formatCell(cell, c, r)
      })
    })

    return this.options.color && this.options.grayOutRow
      ? result.map((row, r) => {
          return this.options.grayOutRow!(this.table[r])
            ? row.map((cell) => {
                return this.options.color.separator(colors.stripColor(cell))
              })
            : row
        })
      : result
  }

  @lazyProp
  get formattedLines(): string[] {
    const lines = this.formattedRows.map((row) => {
      return row.join(this.columnSeparatorFormatted)
    })
    lines.splice(1, 0, this.headerRowSeparatorLineFormatted)
    const headersLine = lines[0]
    lines.push(this.headerRowSeparatorLineFormatted)
    lines.push(headersLine)
    return lines
  }

  toString(): string {
    return this.formattedLines.join('\n')
  }

  protected handleOptions(options: FormatTableOptions = {}): FormatTableOptionsMerged {
    options = { ...options }
    if (!options.columnSeparator) {
      options.columnSeparator = TableFormatter.defaults.columnSeparator
    }
    if (!options.headerRowSeparator) {
      options.headerRowSeparator = TableFormatter.defaults.headerRowSeparator
    }
    options.color = options.color
      ? options.color === true
        ? TableFormatter.defaults.color
        : { ...TableFormatter.defaults.color, ...options.color }
      : defaultColorsNoop
    return options as FormatTableOptionsMerged
  }

  protected cellToString(cell: CellValue | readonly CellValue[], c: number): string {
    if (cell == null) {
      return ''
    } else if (typeof cell === 'string') {
      return cell
    } else if (typeof cell === 'boolean') {
      return cell.toString()
    } else if (typeof cell === 'number') {
      return new NumberFormatter(this.numberColumnPrecisions[c] ?? 0).format(cell)
    } else if (Array.isArray(cell)) {
      return `[${cell.join(', ')}]`
    } else {
      throw new TypeError(`Unexpected cell value type: ${typeof cell}`)
    }
  }

  protected formatCell(cell: string, c: number, r: number): string {
    const originalCell = this.table[r][c]
    if (originalCell == null) {
      return this.formatNil(cell, c)
    } else if (typeof originalCell === 'string') {
      return this.formatString(cell, r, c)
    } else if (typeof originalCell === 'boolean') {
      return this.formatBoolean(cell, c)
    } else if (typeof originalCell === 'number') {
      return this.formatNumber(cell, originalCell, c)
    } else if (Array.isArray(originalCell)) {
      return this.formatString(cell, r, c)
    } else {
      throw new TypeError(`Unexpected cell value type: ${typeof originalCell}`)
    }
  }

  protected formatNil(cell: string, c: number): string {
    return this.alignLeft(cell, c)
  }

  protected formatString(cell: string, r: number, c: number): string {
    cell = this.alignLeft(cell, c)
    if (this.isColumnHeader(r)) {
      return this.options.color.columnHeader(cell)
    }
    if (this.isRowHeader(c)) {
      return this.options.color.rowHeader(cell)
    }
    return this.options.color.string(cell)
  }

  protected formatBoolean(cell: string, c: number): string {
    const padded = this.alignLeft(cell, c)
    if (cell === 'true') {
      return this.options.color.booleanTrue(padded)
    }
    if (cell === 'false') {
      return this.options.color.booleanFalse(padded)
    }
    throw new Error(`Unexpected boolean representation: ${cell}`)
  }

  protected formatNumber(cell: string, originalCell: number | undefined, c: number): string {
    cell = this.alignRight(cell, c)
    return (originalCell ?? 0) < 0
      ? this.options.color.negativeNumber(cell)
      : this.options.color.positiveNumber(cell)
  }

  protected alignLeft(cell: string, c: number): string {
    return cell.padEnd(this.columnWidths[c], ' ')
  }

  protected alignRight(cell: string, c: number): string {
    return cell.padStart(this.columnWidths[c], ' ')
  }

  protected isColumnHeader(r: number): r is 0 {
    return r === 0
  }

  protected isRowHeader(c: number): c is 0 {
    return c === 0
  }
}

type FormatTableOptionsMerged = {
  color: FormatTableColors
  columnSeparator: string
  headerRowSeparator: string
  grayOutRow?: (row: (CellValue | CellValue[])[]) => boolean
}

const defaultColorsNoop: FormatTableColors = {
  separator: (s: string) => {
    return s
  },
  columnHeader: (s: string) => {
    return s
  },
  rowHeader: (s: string) => {
    return s
  },
  string: (s: string) => {
    return s
  },
  positiveNumber: (s: string) => {
    return s
  },
  negativeNumber: (s: string) => {
    return s
  },
  booleanTrue: (s: string) => {
    return s
  },
  booleanFalse: (s: string) => {
    return s
  },
}
