import { mdFormatTable } from '../src/mdFormatTable'
import { mdParseTable } from '../src/mdParseTable'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(mdParseTable.name, () => {
  const HEADER = ['Header 1', 'Header 2']
  const expectNoTable = (markdown: string) => {
    expect(() => {
      return mdParseTable(markdown)
    }).toThrow('Could not parse the markdown table.')
  }

  it('should pass the examples', () => {
    expect(() => {
      const rows = mdParseTable('| a | b |\n|:--|--:|\n| 1 | x \\| y |')
      assert.deepStrictEqual(
        rows,
        [
          ['a', 'b'],
          ['1', 'x | y'],
        ],
        'table'
      )
    }).not.toThrow()
  })

  it('should give rows of texts', () => {
    expectTypeOf(mdParseTable).parameters.toEqualTypeOf<[markdown: string]>()
    expectTypeOf(mdParseTable).returns.toEqualTypeOf<string[][]>()
  })

  describe('table', () => {
    it('should give an empty array for an empty text, one of spaces and one of empty lines', () => {
      for (const markdown of ['', '   ', '\n\n\n']) {
        expect(mdParseTable(markdown)).toEqual([])
      }
    })

    it('should give the rows, the header first', () => {
      const markdown = `
        | Header 1 | Header 2 |
        | -------- | -------- |
        | Cell 1   | Cell 2   |
      `
      expect(mdParseTable(markdown)).toEqual([HEADER, ['Cell 1', 'Cell 2']])
    })

    it('should trim each line and each cell', () => {
      const markdown = `
        |   Header 1   |   Header 2   |
          | -------- | -------- |
        |   Cell 1   |\tCell 2\t|
      `
      expect(mdParseTable(markdown)).toEqual([HEADER, ['Cell 1', 'Cell 2']])
    })

    it('should keep empty cells', () => {
      const markdown = '| Header 1 | Header 2 |\n| - | - |\n| Cell 1   |          |\n|||'
      expect(mdParseTable(markdown)).toEqual([HEADER, ['Cell 1', ''], ['', '']])
    })

    it('should read more than two rows and columns', () => {
      const markdown = '| a | b | c |\n| - | - | - |\n| 1 | 2 | 3 |\n| 4 | 5 | 6 |'
      expect(mdParseTable(markdown)).toEqual([
        ['a', 'b', 'c'],
        ['1', '2', '3'],
        ['4', '5', '6'],
      ])
    })

    it('should leave out empty lines, also between rows', () => {
      const markdown = `
        | Header 1 | Header 2 |

        | -------- | -------- |
        | Cell 1   | Cell 2   |

        | Cell 3   | Cell 4   |
      `
      expect(mdParseTable(markdown)).toEqual([HEADER, ['Cell 1', 'Cell 2'], ['Cell 3', 'Cell 4']])
    })

    it('should read \\r\\n and \\r as line endings', () => {
      for (const eol of ['\r\n', '\r']) {
        expect(mdParseTable(['| a |', '| - |', '| 1 |'].join(eol))).toEqual([['a'], ['1']])
      }
    })

    it('should read a table without outer pipes', () => {
      expect(mdParseTable('a | b\n--|--\n1 | 2')).toEqual([
        ['a', 'b'],
        ['1', '2'],
      ])
    })

    it('should read a table with a header only', () => {
      expect(mdParseTable('| a | b |\n| - | - |')).toEqual([['a', 'b']])
    })

    it('should give a row as many cells as the header, filled with empty ones or cut off', () => {
      expect(mdParseTable('| a | b |\n| - | - |\n| 1 |\n| 2 | 3 | 4 |')).toEqual([
        ['a', 'b'],
        ['1', ''],
        ['2', '3'],
      ])
    })

    it('should keep a body row of dashes, also as the first row below the separator', () => {
      expect(mdParseTable('| a |\n| - |\n| - |\n---')).toEqual([['a'], ['-'], ['---']])
    })
  })

  describe('separator row', () => {
    it('should leave out a separator row with alignment', () => {
      const markdown = '| a | b | c |\n|:--|:-:|--:|\n| 1 | 2 | 3 |'
      expect(mdParseTable(markdown)).toEqual([
        ['a', 'b', 'c'],
        ['1', '2', '3'],
      ])
    })

    it('should throw when the second row is no separator, and for a header alone', () => {
      expectNoTable('| a | b |\n| 1 | 2 |')
      expectNoTable('| a | b |\n| - | x |')
      expectNoTable('| a | b |')
    })

    it('should throw when the separator row has not as many cells as the header', () => {
      expectNoTable('| a | b |\n| - |')
      expectNoTable('| a |\n| - | - |')
    })

    it('should throw for dashes alone below a header, which GitHub reads as a heading', () => {
      expectNoTable('a\n---')
      expectNoTable('| a |\n-')
    })

    it('should read a one column table with a separator of :--- and no pipe', () => {
      expect(mdParseTable('a\n:---\n1')).toEqual([['a'], ['1']])
    })
  })

  describe('escaped pipe', () => {
    const rowOf = (line: string) => {
      return mdParseTable(`a | b\n--|--\n${line}`)[1]
    }

    it('should read an escaped pipe as a pipe in the cell', () => {
      expect(rowOf('| x \\| y | \\|\\| |')).toEqual(['x | y', '||'])
    })

    it('should read an escaped pipe at the end and at the start of a cell, with and without outer pipes', () => {
      expect(rowOf('| \\|x | y\\| |')).toEqual(['|x', 'y|'])
      expect(rowOf('\\|x | y\\|')).toEqual(['|x', 'y|'])
    })

    it('should take one backslash of two before a pipe, and not split', () => {
      expect(rowOf('| x \\\\| y | z |')).toEqual(['x \\| y', 'z'])
    })

    it('should keep a backslash that no pipe follows', () => {
      expect(rowOf('| C:\\temp | x\\ |')).toEqual(['C:\\temp', 'x\\'])
    })
  })

  describe('round trip with mdFormatTable', () => {
    const expectRoundTrip = (table: string[][]) => {
      expect(mdParseTable(mdFormatTable(table))).toEqual(table)
    }

    it('should give back a table, also one with a column of empty cells and a header only', () => {
      expectRoundTrip([
        ['name', 'age'],
        ['Alice', '30'],
        ['---', ':-:'],
      ])
      expectRoundTrip([
        ['a', ''],
        ['1', ''],
      ])
      expectRoundTrip([['a', 'b']])
      expectRoundTrip([[''], ['']])
    })

    it('should give back cells with pipes, also with a backslash before the pipe or at the end of the cell', () => {
      expectRoundTrip([
        ['a|b', '|'],
        ['x\\|y', 'z\\'],
        ['\\\\|', '||'],
      ])
    })

    it('should give back a line break of a cell as <br>', () => {
      expect(mdParseTable(mdFormatTable([['a\nb'], ['c\r\nd']]))).toEqual([['a<br>b'], ['c<br>d']])
    })
  })
})
