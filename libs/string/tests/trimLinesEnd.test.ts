import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { trimLinesEnd } from '../src/trimLinesEnd'

describe(trimLinesEnd.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(trimLinesEnd('  a  \n\tb\t'), '  a\n\tb', 'the end only')
    }).not.toThrow()
  })

  it('should leave a text that has no whitespace at the end of a line', () => {
    expect(trimLinesEnd('')).toBe('')
    expect(trimLinesEnd('Hello, world!\nThis is a test.\n')).toBe('Hello, world!\nThis is a test.\n')
  })

  it('should keep a line of only whitespace as an empty line', () => {
    expect(trimLinesEnd('   \n   \n   ')).toBe('\n\n')
  })

  it('should read Windows line ends, and write Unix ones', () => {
    expect(trimLinesEnd('a  \r\nb\t\r\n')).toBe('a\nb\n')
  })

  it('should take a lone carriage return and U+2028 for no line end', () => {
    expect(trimLinesEnd('a \r b')).toBe('a \r b')
    expect(trimLinesEnd('a \u2028 b')).toBe('a \u2028 b')
  })

  it('should take a string and give a string', () => {
    expectTypeOf(trimLinesEnd).parameters.toEqualTypeOf<[text: string]>()
    expectTypeOf(trimLinesEnd).returns.toEqualTypeOf<string>()
  })
})
