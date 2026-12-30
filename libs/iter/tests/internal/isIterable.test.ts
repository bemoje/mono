import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isIterable } from '../../src/internal/isIterable'
import { it } from 'vitest'

describe(isIterable.name, () => {
  it('should hold for an iterable, a string too', () => {
    for (const value of [[], new Map(), 'ab', '', { [Symbol.iterator]: () => {} }]) {
      expect(isIterable(value)).toBe(true)
    }
  })
  it('should not hold for anything else', () => {
    for (const value of [null, undefined, 1, {}, () => {}, { [Symbol.asyncIterator]: () => {} }]) {
      expect(isIterable(value)).toBe(false)
    }
  })
  it('should narrow the value', () => {
    expectTypeOf(isIterable).guards.toEqualTypeOf<Iterable<unknown>>()
  })
})
