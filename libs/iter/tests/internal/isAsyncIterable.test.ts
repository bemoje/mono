import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isAsyncIterable } from '../../src/internal/isAsyncIterable'
import { it } from 'vitest'

describe(isAsyncIterable.name, () => {
  it('should hold for an async iterable only', () => {
    expect(isAsyncIterable({ [Symbol.asyncIterator]: () => {} })).toBe(true)
    for (const value of [null, undefined, 1, 'ab', [], {}, Promise.resolve([])]) {
      expect(isAsyncIterable(value)).toBe(false)
    }
  })
  it('should narrow the value', () => {
    expectTypeOf(isAsyncIterable).guards.toEqualTypeOf<AsyncIterable<unknown>>()
  })
})
