import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { prefixLines } from '../src/prefixLines'

describe(prefixLines.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(prefixLines('line1\nline2', '> '), '> line1\n> line2', 'a quote')
    }).not.toThrow()
  })

  it('should leave the lines as they are for an empty prefix', () => {
    expect(prefixLines('Hello\nWorld', '')).toBe('Hello\nWorld')
  })

  it('should take the prefix literally', () => {
    expect(prefixLines('a\nb', '$&')).toBe('$&a\n$&b')
  })

  it('should take the empty string for one line', () => {
    expect(prefixLines('', '> ')).toBe('> ')
  })

  it('should prefix the empty line after a final newline too', () => {
    expect(prefixLines('a\n', '> ')).toBe('> a\n> ')
  })

  it('should read Windows line ends, and write Unix ones', () => {
    expect(prefixLines('Hello\r\nWorld', '- ')).toBe('- Hello\n- World')
  })

  it('should take a lone carriage return and U+2028 for no line end', () => {
    expect(prefixLines('a\rb\u2028c', '> ')).toBe('> a\rb\u2028c')
  })

  it('should take two strings and give a string', () => {
    expectTypeOf(prefixLines).parameters.toEqualTypeOf<[text: string, prefix: string]>()
    expectTypeOf(prefixLines).returns.toEqualTypeOf<string>()
  })
})
