import type { ExcelCell } from '../src/types/ExcelCell'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { writeFile } from 'node:fs/promises'
import os from 'node:os'
import { strFromU8 } from 'fflate'
import { unzipSync } from 'fflate'
import fs from 'fs-extra'
import upath from 'upath'
import { readExcelFile } from '../src/readExcelFile'
import { writeExcelFile } from '../src/writeExcelFile'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// writes as it does, until a test says that a write fails
vi.mock(import('node:fs/promises'), async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, writeFile: vi.fn(actual.writeFile) }
})

const MAX_ROWS = 1_048_576
const MAX_COLUMNS = 16_384
const MAX_TEXT_LENGTH = 32_767

describe(writeExcelFile.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(upath.join(os.tmpdir(), 'write-excel-file-'))
    filepath = upath.join(dirpath, 'book.xlsx')
  })

  afterEach(async () => {
    await removeWhenFree(dirpath)
  })

  async function writeAndRead(sheets: Record<string, (ExcelCell | undefined)[][]>) {
    await writeExcelFile(filepath, sheets)
    return await readExcelFile(filepath)
  }

  /** The XML of a part of the written file, for what `readExcelFile` does not tell. */
  async function readPart(partName: string) {
    return strFromU8(unzipSync(await fs.readFile(filepath))[partName]!)
  }

  async function expectRefused(sheets: Record<string, ExcelCell[][]>, message: string) {
    await expect(writeExcelFile(upath.join(dirpath, 'missing', 'book.xlsx'), sheets)).rejects.toThrow(message)
    expect(await fs.readdir(dirpath)).toEqual([])
  }

  it('should write text, numbers and booleans that read back the same, and null and undefined as an empty cell', async () => {
    const rows = [
      ['text', 'æøå 😀', '<a & "b">', '_x000D_', 'two\nlines'],
      [0, -1.5, 0.1 + 0.2, 1e21, Number.MAX_SAFE_INTEGER],
      [true, false, null, 'last', undefined],
    ]

    expect(await writeAndRead({ data: rows })).toEqual({
      data: [rows[0], rows[1], [true, false, undefined, 'last', undefined]],
    })
  })

  it('should write a date, to the millisecond, that reads back as the same Date', async () => {
    const dates = ['1970-01-01T00:00:00.000Z', '2024-05-06T07:08:09.123Z', '9999-12-31T23:59:59.999Z'].map(
      (iso) => {
        return [new Date(iso)]
      }
    )

    expect(await writeAndRead({ data: dates })).toEqual({ data: dates })
  })

  it('should write a date before 1900 that reads back as the same Date', async () => {
    const dates = [
      '1850-03-04T05:06:07.008Z',
      '1899-12-30T00:00:00.000Z',
      '1899-12-31T12:00:00.000Z',
      '1900-01-01T00:00:00.000Z',
      '1900-02-28T23:59:59.999Z',
    ].map((iso) => {
      return [new Date(iso)]
    })

    expect(await writeAndRead({ data: dates })).toEqual({ data: dates })
  })

  it('should write a date with a format that shows date and time', async () => {
    await writeExcelFile(filepath, { data: [[new Date('2024-05-06T07:08:09Z')]] })

    // the cell has the second style, which is the first with a format of its own
    expect(await readPart('xl/worksheets/sheet1.xml')).toContain('<c r="A1" s="1">')
    expect(await readPart('xl/styles.xml')).toContain('<numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss"/>')
    expect(await readPart('xl/styles.xml')).toContain('<xf numFmtId="164" applyNumberFormat="1">')
  })

  it('should make each column with a date wide enough to show it', async () => {
    const date = new Date('2024-05-06T07:08:09Z')

    await writeExcelFile(filepath, {
      data: [
        ['a', 'b', date, 'd'],
        [date, 'b'],
      ],
    })

    const columns = (await readPart('xl/worksheets/sheet1.xml')).match(/<col [^>]*>/g)
    expect(columns).toEqual([
      '<col min="1" max="1" width="20" customWidth="1"/>',
      '<col min="3" max="3" width="20" customWidth="1"/>',
    ])
  })

  it('should write text that looks like a formula or a number as text', async () => {
    const rows = [['=1+1', '+1', '@a', '0012', '1e3', 'TRUE', '2024-05-06', '#N/A']]

    expect(await writeAndRead({ data: rows })).toEqual({ data: rows })
    expect(await readPart('xl/worksheets/sheet1.xml')).not.toContain('<f>')
  })

  it('should leave control characters out of text, and write a CRLF that reads back as LF', async () => {
    const sheets = await writeAndRead({ data: [['a\u0000b\u0001c\u001Bd', 'e\tf\ng', 'h\r\ni']] })

    expect(sheets.data).toEqual([['abcd', 'e\tf\ng', 'h\ni']])
  })

  it('should write several worksheets in the order of the keys', async () => {
    const sheets = {
      locations: [
        ['ID', 'Country', 'City'],
        ['1', 'DK', 'Aarhus'],
        ['2', 'DK', 'Copenhagen'],
      ],
      employees: [
        ['Name', 'Age', 'Title'],
        ['John', '30', 'Software Developer'],
        ['Jane', '28', 'Data Scientist'],
      ],
    }

    const written = await writeAndRead(sheets)

    expect(written).toEqual(sheets)
    expect(Object.keys(written)).toEqual(['locations', 'employees'])
  })

  it('should write empty rows, empty cells and a worksheet without rows', async () => {
    const sparseRows: ExcelCell[][] = []
    sparseRows[2] = ['a']
    const sparseRow: ExcelCell[] = []
    sparseRow[2] = 'b'

    const sheets = await writeAndRead({
      empty: [[], [null, 'a'], []],
      sparse: sparseRows,
      sparseCells: [sparseRow],
      none: [],
    })

    expect(sheets).toEqual({
      empty: [
        [undefined, undefined],
        [undefined, 'a'],
      ],
      sparse: [[undefined], [undefined], ['a']],
      sparseCells: [[undefined, undefined, 'b']],
      none: [],
    })
  })

  it('should write a worksheet named __proto__ or constructor', async () => {
    await writeExcelFile(filepath, { ['__proto__']: [['a']], constructor: [['b']] })

    const workbook = await readPart('xl/workbook.xml')
    expect(workbook).toContain('name="__proto__"')
    expect(workbook).toContain('name="constructor"')
  })

  it('should replace an existing file', async () => {
    await writeExcelFile(filepath, { old: [['a'], ['b']] })

    expect(await writeAndRead({ new: [['c']] })).toEqual({ new: [['c']] })
    expect(await fs.readdir(dirpath)).toEqual(['book.xlsx'])
  })

  it('should make missing directories', async () => {
    filepath = upath.join(dirpath, 'a', 'b', 'book.xlsx')

    expect(await writeAndRead({ data: [['a']] })).toEqual({ data: [['a']] })
  })

  it('should throw for no worksheets, and write nothing', async () => {
    await expectRefused({}, 'No worksheets to write')
  })

  it('should throw for an empty worksheet name', async () => {
    await expectRefused({ '': [['a']] }, 'Not a name of a worksheet: ""')
  })

  it('should throw for a worksheet name with a control character', async () => {
    // and the other characters that would be left out of the name, or changed
    for (const name of ['a\u0000', 'a\nb', 'a\tb', 'a\uD800', 'a\uFFFF', 'a\uFFFD']) {
      await expectRefused({ [name]: [['a']] }, 'Not a name of a worksheet')
    }
  })

  it('should throw for a worksheet name that Excel refuses, and write nothing, not even a missing directory', async () => {
    for (const name of ['History', 'hISTORY']) {
      await expectRefused({ [name]: [['a']] }, 'Not a name of a worksheet')
    }
    const tooLong = 'a'.repeat(32)
    for (const name of [tooLong, 'a/b', 'a\\b', 'a?b', 'a*b', 'a[b', 'a]b', 'a:b', "'a", "a'"]) {
      await expectRefused({ fine: [['a']], [name]: [['a']] }, 'Sheet name')
    }
  })

  it('should throw for two worksheet names that differ only in case', async () => {
    await expectRefused({ data: [['a']], Data: [['b']] }, 'Duplicate sheet name')
  })

  it('should throw for a number that is not finite', async () => {
    for (const number of [NaN, Infinity, -Infinity]) {
      await expectRefused({ data: [['a'], ['b', number]] }, 'column 2 in row 2 of worksheet "data"')
    }
  })

  it('should throw for an invalid Date', async () => {
    await expectRefused({ data: [[new Date('no date')]] }, 'column 1 in row 1 of worksheet "data"')
  })

  it('should take a text of 32767 characters, and throw for one more', async () => {
    const longest = 'a'.repeat(MAX_TEXT_LENGTH)

    await expectRefused({ data: [[`${longest}a`]] }, 'column 1 in row 1')
    expect(await writeAndRead({ data: [[longest]] })).toEqual({ data: [[longest]] })
  })

  it('should take 16384 columns, and throw for one more', async () => {
    const widest: ExcelCell[] = Array.from({ length: MAX_COLUMNS }, () => {
      return null
    })
    widest[MAX_COLUMNS - 1] = 'last'

    await expectRefused({ data: [[...widest, null]] }, 'More than 16384 columns in row 1')
    expect(await writeAndRead({ data: [widest] })).toEqual({
      data: [
        [
          ...Array.from({ length: MAX_COLUMNS - 1 }, () => {
            return undefined
          }),
          'last',
        ],
      ],
    })
  })

  it('should throw for more than 1048576 rows', async () => {
    // sparse: it has the length, and no rows to make
    const rows: ExcelCell[][] = []
    rows.length = MAX_ROWS + 1

    await expectRefused({ data: rows }, 'Worksheet "data" has more than 1048576 rows')
  })

  it('should keep the existing file and leave no partial file when the write fails', async () => {
    await writeExcelFile(filepath, { old: [['a']] })
    const existing = await fs.readFile(filepath)
    const { writeFile: writeForReal } =
      await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
    // as on a full disk: a part of it is written
    vi.mocked(writeFile).mockImplementationOnce(async (partialFilepath) => {
      await writeForReal(partialFilepath, 'a part')
      throw new Error('disk full')
    })

    await expect(writeExcelFile(filepath, { new: [['b']] })).rejects.toThrow('disk full')

    expect(await fs.readdir(dirpath)).toEqual(['book.xlsx'])
    expect(await fs.readFile(filepath)).toEqual(existing)
  })

  it('should throw the error of the write when the partial file cannot be removed either', async () => {
    vi.mocked(writeFile).mockRejectedValueOnce(new Error('disk full'))
    const remove = vi.spyOn(fs, 'rm').mockRejectedValueOnce(new Error('locked'))

    await expect(writeExcelFile(filepath, { data: [['a']] })).rejects.toThrow('disk full')

    expect(remove).toHaveBeenCalledWith(expect.stringMatching(/\.partial$/), { force: true })
    remove.mockRestore()
  })

  it('should leave no partial file when the file cannot be put in place', async () => {
    // a directory of that name: the rename onto it fails on every system
    const inside = upath.join(filepath, 'inside.txt')
    await fs.outputFile(inside, 'kept')

    await expect(writeExcelFile(filepath, { data: [['a']] })).rejects.toThrow('rename')

    expect(await fs.readdir(dirpath)).toEqual(['book.xlsx'])
    expect(await fs.readFile(inside, 'utf8')).toBe('kept')
  })
})
