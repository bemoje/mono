import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { removeEmptyLines } from '../src/removeEmptyLines'

describe(removeEmptyLines.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(removeEmptyLines('a\n\n \nb\n'), 'a\nb', 'empty lines')
    }).not.toThrow()
  })

  it('should remove the lines that are empty or hold only whitespace', () => {
    const text = ['', 'list:', ' 1. some text', '', '\t\t ', '   a. some text', '', ' '].join('\n')
    expect(removeEmptyLines(text)).toBe(['list:', ' 1. some text', '   a. some text'].join('\n'))
  })

  it('should give the empty string for a text of empty lines', () => {
    expect(removeEmptyLines('')).toBe('')
    expect(removeEmptyLines('\n\n\n\n')).toBe('')
  })

  it('should read Windows line ends, and write Unix ones', () => {
    expect(removeEmptyLines('Hello\r\n\r\nWorld\r\n\r\n')).toBe('Hello\nWorld')
  })

  it('should take a lone carriage return and U+2028 for no line end', () => {
    expect(removeEmptyLines('a\r\rb\u2028\u2028c')).toBe('a\r\rb\u2028\u2028c')
  })

  it('should take a string and give a string', () => {
    expectTypeOf(removeEmptyLines).parameters.toEqualTypeOf<[text: string]>()
    expectTypeOf(removeEmptyLines).returns.toEqualTypeOf<string>()
  })
})
