import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { parseCsvHeaderLine } from '../src/parseCsvHeaderLine'
import { tableToCsv } from '../src/tableToCsv'

describe(parseCsvHeaderLine.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(parseCsvHeaderLine('name;age;city'), ['name', 'age', 'city'])
      assert.deepStrictEqual(
        parseCsvHeaderLine('name,age,city', ','),
        ['name', 'age', 'city'],
        'another delimiter'
      )
      assert.deepStrictEqual(parseCsvHeaderLine('id;"a;b"'), ['id', 'a;b'], 'the delimiter in a name')
    }).not.toThrow()
  })

  it('should take the quotes off a name', () => {
    expect(parseCsvHeaderLine('"name";"age";"city"')).toEqual(['name', 'age', 'city'])
    expect(parseCsvHeaderLine('"name","age",city', ',')).toEqual(['name', 'age', 'city'])
  })

  it('should not split inside quotes', () => {
    expect(parseCsvHeaderLine('"a;b";c')).toEqual(['a;b', 'c'])
    expect(parseCsvHeaderLine('a;";b;;c;";d')).toEqual(['a', ';b;;c;', 'd'])
  })

  it('should make one quote of two inside quotes, and of none outside them', () => {
    expect(parseCsvHeaderLine('"say ""hi""";"""";"";a""b')).toEqual(['say "hi"', '"', '', 'a""b'])
  })

  it('should leave out the whitespace around a name, and keep it inside quotes', () => {
    expect(parseCsvHeaderLine(' a ; " b " ;c\r')).toEqual(['a', ' b ', 'c'])
    expect(parseCsvHeaderLine('\uFEFF"a;b";c')).toEqual(['a;b', 'c'])
  })

  it('should give an empty name for an empty cell, also between tabs', () => {
    expect(parseCsvHeaderLine('')).toEqual([''])
    expect(parseCsvHeaderLine(';a;')).toEqual(['', 'a', ''])
    expect(parseCsvHeaderLine('"a"\t\t"b"\t', '\t')).toEqual(['a', '', 'b', ''])
  })

  it('should take a quote that is never closed, or not at the start, as a character', () => {
    expect(parseCsvHeaderLine('a;"b;c')).toEqual(['a', '"b', 'c'])
    expect(parseCsvHeaderLine('5" pipe;b')).toEqual(['5" pipe', 'b'])
    expect(parseCsvHeaderLine('"')).toEqual(['"'])
  })

  it('should read back the headers that tableToCsv writes', () => {
    const headers = ['', 'a', 'a;b', 'a,b', 'say "hi"', '"', '""', '";"', 'a\nb', 'c\r\nd', '\t', 'æ 😀']
    for (const delimiter of [';', ',', '\t', '|']) {
      const written = headers.filter((header) => {
        return header.trim() === header || header.includes(delimiter)
      })
      expect(parseCsvHeaderLine(tableToCsv([written], delimiter), delimiter)).toEqual(written)
    }
  })

  it('should have the type of what it takes and gives', () => {
    expectTypeOf(parseCsvHeaderLine).parameters.toEqualTypeOf<[headerLine: string, delimiter?: string]>()
    expectTypeOf(parseCsvHeaderLine).returns.toEqualTypeOf<string[]>()
  })
})
