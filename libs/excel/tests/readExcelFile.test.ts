// @reads libs/excel/tests/fixtures/*
import type { ExcelCell } from '../src/types/ExcelCell'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import os from 'node:os'
import fs from 'fs-extra'
import upath from 'upath'
import writeXlsxFile from 'write-excel-file/node'
import { readExcelFile } from '../src/readExcelFile'
import { writeExcelFile } from '../src/writeExcelFile'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// made by Excel, for what the lib cannot write
function readFixture(filename: string) {
  return readExcelFile(upath.join(import.meta.dirname, 'fixtures', filename))
}

/** The rows of the worksheet `data` of `excel.xlsx`, by their number in Excel. */
async function readExcelRow(rowNumber: number) {
  const { data } = await readFixture('excel.xlsx')
  // the fixture has the worksheet, and every test asks for a row it has
  return data![rowNumber - 1]!
}

describe(readExcelFile.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(upath.join(os.tmpdir(), 'read-excel-file-'))
    filepath = upath.join(dirpath, 'book.xlsx')
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await removeWhenFree(dirpath)
  })

  async function writeAndRead(sheets: Record<string, ExcelCell[][]>) {
    await writeExcelFile(filepath, sheets)
    return await readExcelFile(filepath)
  }

  it('should read every worksheet by its name, in the order of the file', async () => {
    const sheets = await writeAndRead({ b: [['1']], a: [['2']], c: [['3']] })

    expect(Object.entries(sheets)).toEqual([
      ['b', [['1']]],
      ['a', [['2']]],
      ['c', [['3']]],
    ])
  })

  it('should put worksheets named by whole numbers first', async () => {
    const sheets = await writeAndRead({ 'data': [], '2024': [], '7': [] })

    expect(Object.keys(sheets)).toEqual(['7', '2024', 'data'])
  })

  it('should read a worksheet named __proto__ or constructor as a property of its own', async () => {
    const sheets = await writeAndRead({ ['__proto__']: [['a']], constructor: [['b']] })

    expect(Object.getPrototypeOf(sheets)).toBe(Object.prototype)
    expect(Object.entries(sheets)).toEqual([
      ['__proto__', [['a']]],
      ['constructor', [['b']]],
    ])
  })

  it('should read text, numbers, booleans and dates as their types', async () => {
    const row = ['text', 1.5, true, false, new Date('2024-05-06T07:08:09Z')]

    expect(await writeAndRead({ data: [row] })).toEqual({ data: [row] })
  })

  it('should read a percentage, an amount of money and a fraction as numbers', async () => {
    // as %, as kr., as €, as a fraction and in scientific notation
    expect((await readExcelRow(4)).slice(0, 5)).toEqual([0.5, 0.5, 0.5, 0.5, 0.5])
  })

  it('should read a date the same in any time zone', async () => {
    const date = new Date('2024-05-06T23:30:00Z')
    await writeExcelFile(filepath, { data: [[date]] })

    for (const [timeZone, offsetMinutes] of [
      ['Pacific/Kiritimati', -840],
      ['Pacific/Pago_Pago', 660],
    ] as const) {
      vi.stubEnv('TZ', timeZone)

      expect(date.getTimezoneOffset()).toBe(offsetMinutes)
      expect((await readExcelFile(filepath)).data).toEqual([[date]])
      expect((await readExcelRow(1))[7]).toEqual(new Date('2020-05-06T07:08:09Z'))
    }
  })

  it('should read a date before 1900-03-01, and one in the 1904 date system', async () => {
    // 1900-02-29, which Excel counts, is between the last two
    expect((await readExcelRow(5)).slice(1, 4)).toEqual([
      new Date('1900-01-01Z'),
      new Date('1900-02-28Z'),
      new Date('1900-03-01Z'),
    ])
    expect((await readFixture('date1904.xlsx')).data).toEqual([
      [new Date('2020-05-06T07:08:09Z'), new Date('1904-01-01T12:00:00Z')],
    ])
  })

  it('should read a cell with only a time as that time on 1899-12-31', async () => {
    expect((await readExcelRow(5))[0]).toEqual(new Date('1899-12-31T12:00:00Z'))
  })

  it('should read a formula as its result, also when that is a date', async () => {
    const [sum, joined, , , comparison, , fallback, date] = await readExcelRow(1)

    expect([sum, joined, comparison, fallback]).toEqual([3, 'xy', true, 'oops'])
    expect(date).toEqual(new Date('2020-05-06T07:08:09Z'))
  })

  it('should read a formula without a result and a formula that gives an empty text as undefined', async () => {
    const formulaWithoutResult = { type: 'Formula', value: '1+1' } as const
    await fs.writeFile(filepath, await writeXlsxFile([[formulaWithoutResult, 'x']]).toBuffer())

    expect(Object.values(await readExcelFile(filepath))).toEqual([[[undefined, 'x']]])
    expect((await readExcelRow(1))[5]).toBeUndefined()
  })

  it('should read a link as its text', async () => {
    expect((await readExcelRow(3))[0]).toBe('a link')
  })

  it('should read rich text as its text, also where a part of it is a space', async () => {
    expect((await readExcelRow(3))[1]).toBe('a b c')
  })

  it('should read an error as undefined, typed or from a formula', async () => {
    const [, , fromFormula, typed] = await readExcelRow(1)

    expect([fromFormula, typed]).toEqual([undefined, undefined])
  })

  it('should read merged cells as the value in the first and undefined in the others', async () => {
    const { data } = await readFixture('excel.xlsx')

    // A6:B7 is merged: row 7 has nothing but cells of it, and is left out as an empty row at the end
    expect(data).toHaveLength(6)
    expect(data![5]).toEqual([
      'merged',
      ...Array.from({ length: 7 }, () => {
        return undefined
      }),
    ])
  })

  it('should trim text, and read text of only spaces as undefined', async () => {
    const [, , padded, onlySpaces] = await readExcelRow(3)

    expect([padded, onlySpaces]).toEqual(['padded', undefined])
  })

  it('should read a line break that Excel wrote as CRLF as LF', async () => {
    expect((await readExcelRow(3))[4]).toBe('line\nbreak')
  })

  it('should read a carriage return that Excel wrote as _x000D_', async () => {
    expect((await readExcelRow(3))[5]).toBe('a\rb')
  })

  it('should keep empty rows before and between rows with values, and leave out those at the end', async () => {
    const sheets = await writeAndRead({ data: [[], ['a'], [], ['b'], [], [null]] })

    expect(sheets.data).toEqual([[undefined], ['a'], [undefined], ['b']])
  })

  it('should read an empty cell as undefined, with every row as long as the widest', async () => {
    const sheets = await writeAndRead({ data: [['a'], [null, 'b', null, 'd'], ['e', 'f']] })

    expect(sheets.data).toEqual([
      ['a', undefined, undefined, undefined],
      [undefined, 'b', undefined, 'd'],
      ['e', 'f', undefined, undefined],
    ])
  })

  it('should give only the rows of the first worksheet with returnFirstSheet', async () => {
    await writeExcelFile(filepath, { first: [['a', 1]], second: [['b']] })

    expect(await readExcelFile(filepath, { returnFirstSheet: true })).toEqual([['a', 1]])
    expect(await readExcelFile(filepath, { returnFirstSheet: false })).toEqual({
      first: [['a', 1]],
      second: [['b']],
    })
  })

  it('should read a worksheet without values as no rows', async () => {
    expect((await readFixture('excel.xlsx')).empty).toEqual([])
  })

  it('should read a hidden worksheet', async () => {
    expect((await readFixture('excel.xlsx'))['2024']).toEqual([
      [undefined, undefined],
      [undefined, 1],
    ])
  })

  it('should leave out a chart sheet', async () => {
    // the file has a chart sheet named chart
    expect(Object.keys(await readFixture('excel.xlsx'))).toEqual(['2024', 'data', 'empty'])
  })

  it('should reject for a file that is missing', async () => {
    await expect(readExcelFile(filepath)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('should reject for a file that is not an .xlsx', async () => {
    for (const content of ['name,age\nAda,36\n', '']) {
      await fs.writeFile(filepath, content)

      await expect(readExcelFile(filepath)).rejects.toThrow()
    }
  })

  it('should reject for an .xlsx that is cut off', async () => {
    await writeExcelFile(filepath, { data: [['a', 1]] })
    const content = await fs.readFile(filepath)
    await fs.writeFile(filepath, content.subarray(0, content.length / 2))

    await expect(readExcelFile(filepath)).rejects.toThrow('unzip')
  })
})
