import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { trimLinesStart } from '../src/trimLinesStart'

describe(trimLinesStart.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(trimLinesStart('  a  \n\tb\t'), 'a  \nb\t', 'the start only')
    }).not.toThrow()
  })

  it('should leave a text that has no whitespace at the start of a line', () => {
    expect(trimLinesStart('')).toBe('')
    expect(trimLinesStart('line1\nline2')).toBe('line1\nline2')
  })

  it('should keep a line of only whitespace as an empty line', () => {
    expect(trimLinesStart('  \n  \n  ')).toBe('\n\n')
    expect(trimLinesStart('  a\n')).toBe('a\n')
  })

  it('should read Windows line ends, and write Unix ones', () => {
    expect(trimLinesStart('  line1\r\n  line2\r\n  line3')).toBe('line1\nline2\nline3')
  })

  it('should take a lone carriage return and U+2028 for no line end', () => {
    expect(trimLinesStart('a \r b')).toBe('a \r b')
    expect(trimLinesStart('a \u2028 b')).toBe('a \u2028 b')
  })

  it('should take a string and give a string', () => {
    expectTypeOf(trimLinesStart).parameters.toEqualTypeOf<[text: string]>()
    expectTypeOf(trimLinesStart).returns.toEqualTypeOf<string>()
  })
})
