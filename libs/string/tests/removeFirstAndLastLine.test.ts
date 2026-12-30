import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { removeFirstAndLastLine } from '../src/removeFirstAndLastLine'

describe(removeFirstAndLastLine.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(removeFirstAndLastLine('```\ncode\n```'), 'code', 'a fence')
    }).not.toThrow()
  })

  it('should give the empty string for a text of two lines or fewer', () => {
    expect(removeFirstAndLastLine('')).toBe('')
    expect(removeFirstAndLastLine('one line')).toBe('')
    expect(removeFirstAndLastLine('first\nsecond')).toBe('')
  })

  it('should take a final newline for an empty last line', () => {
    expect(removeFirstAndLastLine('a\nb\nc\n')).toBe('b\nc')
    expect(removeFirstAndLastLine('\n\n\n')).toBe('\n')
  })

  it('should read Windows line ends, and write Unix ones', () => {
    expect(removeFirstAndLastLine('a\r\nb\r\nc\r\nd')).toBe('b\nc')
  })

  it('should take a lone carriage return and U+2028 for no line end', () => {
    expect(removeFirstAndLastLine('a\nb\rc\u2028d\ne')).toBe('b\rc\u2028d')
  })

  it('should take a string and give a string', () => {
    expectTypeOf(removeFirstAndLastLine).parameters.toEqualTypeOf<[text: string]>()
    expectTypeOf(removeFirstAndLastLine).returns.toEqualTypeOf<string>()
  })
})
