import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { trimLines } from '../src/trimLines'

describe(trimLines.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(trimLines('  a  \n\tb\t'), 'a\nb', 'both ends')
    }).not.toThrow()
  })

  it('should leave a text that has no whitespace to trim', () => {
    expect(trimLines('')).toBe('')
    expect(trimLines('Hello,\nWorld!')).toBe('Hello,\nWorld!')
  })

  it('should keep a line of only whitespace as an empty line', () => {
    expect(trimLines('     \n     ')).toBe('\n')
    expect(trimLines('a\n')).toBe('a\n')
  })

  it('should read Windows line ends, and write Unix ones', () => {
    expect(trimLines(' a \r\n b \r\n')).toBe('a\nb\n')
  })

  it('should take a lone carriage return and U+2028 for no line end', () => {
    expect(trimLines('a \r b')).toBe('a \r b')
    expect(trimLines('a \u2028 b')).toBe('a \u2028 b')
  })

  it('should take a string and give a string', () => {
    expectTypeOf(trimLines).parameters.toEqualTypeOf<[text: string]>()
    expectTypeOf(trimLines).returns.toEqualTypeOf<string>()
  })
})
