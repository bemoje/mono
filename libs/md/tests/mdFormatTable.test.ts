import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mdFormatTable } from '../src/mdFormatTable'

describe(mdFormatTable.name, () => {
  it('examples', () => {
    expect(() => {
      const markdown = mdFormatTable([
        ['name', 'note'],
        ['Ann', 'x | y'],
      ])
      assert.strictEqual(markdown, '| name | note   |\n| ---- | ------ |\n| Ann  | x \\| y |', 'table')
    }).not.toThrow()
  })

  it('should convert a simple table to markdown', () => {
    const table = [
      ['Name', 'Age'],
      ['Alice', '30'],
      ['Bob', '25'],
    ]
    const result = mdFormatTable(table)
    expect(result).toBe(['| Name  | Age |', '| ----- | --- |', '| Alice | 30  |', '| Bob   | 25  |'].join('\n'))
  })

  it('should pad cells to equal column widths', () => {
    const table = [
      ['A', 'LongerHeader'],
      ['Short', 'B'],
    ]
    const result = mdFormatTable(table)
    const lines = result.split('\n')
    expect(lines[0]).toBe('| A     | LongerHeader |')
    expect(lines[1]).toBe('| ----- | ------------ |')
    expect(lines[2]).toBe('| Short | B            |')
  })

  it('should handle a single-row table (header only)', () => {
    const table = [['Col1', 'Col2']]
    const result = mdFormatTable(table)
    expect(result).toBe(['| Col1 | Col2 |', '| ---- | ---- |'].join('\n'))
  })

  it('should handle a single-column table', () => {
    const table = [['Header'], ['Value']]
    const result = mdFormatTable(table)
    expect(result).toBe(['| Header |', '| ------ |', '| Value  |'].join('\n'))
  })

  it('should throw on empty table', () => {
    expect(() => {
      return mdFormatTable([])
    }).toThrow('Invalid table')
  })

  it('should throw on rows with mismatched column counts', () => {
    const table = [
      ['A', 'B'],
      ['C', 'D', 'E'],
    ]
    expect(() => {
      return mdFormatTable(table)
    }).toThrow('Invalid table')
  })

  it('should write a pipe in a cell as \\|, in the header too', () => {
    expect(mdFormatTable([['a|b'], ['||']])).toBe(['| a\\|b |', '| ---- |', '| \\|\\| |'].join('\n'))
  })

  it('should pad to the width of the written cell', () => {
    const table = [['h'], ['a|'], ['b']]
    expect(mdFormatTable(table)).toBe(['| h   |', '| --- |', '| a\\| |', '| b   |'].join('\n'))
  })

  it('should write \\n, \\r\\n and \\r in a cell as <br>', () => {
    const [header] = mdFormatTable([['a\nb', 'c\r\nd', 'e\rf']]).split('\n')
    expect(header).toBe('| a<br>b | c<br>d | e<br>f |')
  })

  it('should give a column of empty cells a separator of one dash', () => {
    const table = [
      ['', 'a'],
      ['', 'b'],
    ]
    expect(mdFormatTable(table)).toBe(['|   | a |', '| - | - |', '|   | b |'].join('\n'))
  })

  it('should throw on a table without columns, as [[]]', () => {
    expect(() => {
      return mdFormatTable([[]])
    }).toThrow('Invalid table')
  })

  it('should take readonly rows and give a text', () => {
    expectTypeOf(mdFormatTable).parameter(0).toEqualTypeOf<readonly (readonly string[])[]>()
    expectTypeOf(mdFormatTable).returns.toEqualTypeOf<string>()
    expect(mdFormatTable([['a'], ['1']] as const)).toBe('| a |\n| - |\n| 1 |')
  })
})
