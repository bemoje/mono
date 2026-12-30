import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { limitEmptyLines } from '../src/limitEmptyLines'

describe(limitEmptyLines.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(limitEmptyLines('a\n\n\n\nb', 1), 'a\n\nb', 'one')
      assert.strictEqual(limitEmptyLines('a\n\n\n\nb', 0), 'a\nb', 'none')
    }).not.toThrow()
  })

  it.each([
    [0, 'a\nb\nc'],
    [1, 'a\nb\n\nc'],
    [2, 'a\nb\n\nc'],
  ])('should allow at most %i empty lines, with either line end', (max, expected) => {
    expect(limitEmptyLines('a\nb\n\nc', max)).toBe(expected)
    expect(limitEmptyLines('a\r\nb\r\n\r\nc', max)).toBe(expected)
  })

  it.each([
    [0, 'a\nb'],
    [1, 'a\n\nb'],
    [2, 'a\n\n\nb'],
  ])('should cut a longer run down to %i, with either line end', (max, expected) => {
    expect(limitEmptyLines('a\n\n\n\n\nb', max)).toBe(expected)
    expect(limitEmptyLines('a\r\n\r\n\r\n\r\n\r\nb', max)).toBe(expected)
  })

  it('should count a line of only whitespace as empty, and keep what it holds', () => {
    expect(limitEmptyLines('a\n \n \nb', 1)).toBe('a\n \nb')
    expect(limitEmptyLines('a\n\t\n\n \nb', 0)).toBe('a\nb')
  })

  it('should count at the start and the end of the text too', () => {
    expect(limitEmptyLines('\n\n\na', 1)).toBe('\na')
    expect(limitEmptyLines('a\n\n\n', 1)).toBe('a\n')
    expect(limitEmptyLines('\n\n\na\n\n\nb\n\n\n', 2)).toBe('\n\na\n\n\nb\n\n')
    expect(limitEmptyLines('\n\n', 1)).toBe('')
  })

  it('should give one kind of line end, also where nothing is cut', () => {
    expect(limitEmptyLines('x\r\ny\r\n\r\n\r\n\r\nz', 2)).toBe('x\ny\n\n\nz')
    expect(limitEmptyLines('x\r\ny\r\n\r\n\r\nz\r\n', 2)).toBe('x\ny\n\n\nz\n')
  })

  it('should take a lone carriage return and U+2028 for no line end', () => {
    expect(limitEmptyLines('a\r\r\rb', 0)).toBe('a\r\r\rb')
    expect(limitEmptyLines('a\u2028\u2028b', 0)).toBe('a\u2028\u2028b')
  })

  it('should take a negative max for 0', () => {
    expect(limitEmptyLines('a\n\n\nb', -1)).toBe('a\nb')
  })

  it('should give the empty string for the empty string', () => {
    expect(limitEmptyLines('', 0)).toBe('')
    expect(limitEmptyLines('', 2)).toBe('')
  })

  it('should take a text and a number, and give a string', () => {
    expectTypeOf(limitEmptyLines).parameters.toEqualTypeOf<[text: string, max: number]>()
    expectTypeOf(limitEmptyLines).returns.toEqualTypeOf<string>()
  })
})
