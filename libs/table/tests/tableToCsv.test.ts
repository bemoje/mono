import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'node:fs/promises'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { readCsvFile } from '@bemoje/spreadsheet/readCsvFile'
import { tableToCsv } from '../src/tableToCsv'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(tableToCsv.name, () => {
  it('examples', () => {
    expect(() => {
      const table = [
        ['name', 'note'],
        ['Ann', 'a;b'],
        ['Bo', null],
      ]
      assert.strictEqual(tableToCsv(table), 'name;note\nAnn;"a;b"\nBo;')
      assert.strictEqual(tableToCsv(table, ','), 'name,note\nAnn,a;b\nBo,', 'another delimiter')
    }).not.toThrow()
  })

  it('should quote a cell that holds the delimiter, a quote or a line break, and double its quotes', () => {
    expect(tableToCsv([['a,b', 'c;d', 'e"f']], ',')).toBe('"a,b",c;d,"e""f"')
    expect(tableToCsv([['a\nb', 'c\r\nd', 'e\r']])).toBe('"a\nb";"c\r\nd";"e\r"')
  })

  it('should write null, undefined and a hole as an empty cell, and other values as their text', () => {
    const sparse: unknown[] = [null, undefined]
    sparse[3] = 0
    expect(tableToCsv([sparse, [false, 1.5, '', ' x ']])).toBe(';;;0\nfalse;1.5;; x ')
  })

  it('should tell a row of one empty cell from a row with no cells', () => {
    expect(tableToCsv([['a'], [''], []])).toBe('a\n""\n')
  })

  it('should give empty text for a table with no rows', () => {
    expect(tableToCsv([])).toBe('')
  })

  it('should throw for a delimiter that cannot tell cells apart', () => {
    for (const delimiter of ['', '"', '\n', '\r', ';;']) {
      expect(() => {
        return tableToCsv([['a', 'b']], delimiter)
      }).toThrow(`got ${JSON.stringify(delimiter)}.`)
    }
  })

  describe('read back', () => {
    let dirpath: string

    beforeEach(async () => {
      dirpath = await fs.mkdtemp(path.join(os.tmpdir(), 'tableToCsv-'))
    })

    afterEach(async () => {
      await removeWhenFree(dirpath)
    })

    it('should give the CSV reader of the repo the text of each cell', async () => {
      const texts = [
        '',
        'a',
        'a;b',
        'a,b',
        '"',
        '""',
        '"a"',
        'a"',
        '";"',
        '","',
        '\n',
        '\r',
        'a\r\nb',
        'æ|\t',
        ' ',
      ]
      const headers = ['one', 'two;"2"', 'three\n3']
      const rows = texts.flatMap((first) => {
        return texts.map((second) => {
          return [first, second, first]
        })
      })
      const filepath = path.join(dirpath, 'file.csv')
      for (const separator of [';', ',', '\t', '|']) {
        await fs.writeFile(filepath, tableToCsv([headers, ...rows], separator))
        const objects = await readCsvFile(filepath, { separator })
        expect(objects.map(Object.values)).toEqual(rows)
        expect(Object.keys(objects[0]!)).toEqual(headers)
      }
    })

    it('should leave a byte order mark that the text starts with to the reader, as that of the file', async () => {
      const table = [['a;b'], ['\uFEFFx']]
      const filepath = path.join(dirpath, 'file.csv')
      await fs.writeFile(filepath, `\uFEFF${tableToCsv(table)}`)
      expect(await readCsvFile(filepath, { separator: ';' })).toEqual([{ 'a;b': '\uFEFFx' }])
      expect(tableToCsv([['\uFEFFa']])).toBe('\uFEFFa')
      await fs.writeFile(filepath, tableToCsv([['\uFEFFa'], ['x']]))
      expect(await readCsvFile(filepath, { separator: ';' })).toEqual([{ a: 'x' }])
    })

    it('should give a column of empty cells back', async () => {
      const filepath = path.join(dirpath, 'file.csv')
      await fs.writeFile(filepath, tableToCsv([['a'], [''], ['x'], ['']]))
      expect(await readCsvFile(filepath, { separator: ';' })).toEqual([{ a: '' }, { a: 'x' }, { a: '' }])
    })
  })

  it('should take a readonly table of any cell', () => {
    expectTypeOf(tableToCsv([[1, null]] as const)).toEqualTypeOf<string>()
    expectTypeOf(tableToCsv).parameter(0).toEqualTypeOf<readonly (readonly unknown[])[]>()
  })
})
