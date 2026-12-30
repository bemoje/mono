import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isPlainObject } from '../../src/internal/isPlainObject'
import { it } from 'vitest'

describe(isPlainObject.name, () => {
  it('should hold for an object whose prototype is that of an object or null', () => {
    expect(isPlainObject({ a: 1 })).toBe(true)
    expect(isPlainObject(Object.create(null))).toBe(true)
  })
  it('should not hold for an instance, an iterable, or what is no object', () => {
    const iterables = [{ [Symbol.iterator]: () => {} }, { [Symbol.asyncIterator]: () => {} }]
    for (const value of [...iterables, new Date(), Object.create({}), [], () => {}, 'ab', 1, null, undefined]) {
      expect(isPlainObject(value)).toBe(false)
    }
  })
  it('should narrow the value', () => {
    expectTypeOf(isPlainObject).guards.toEqualTypeOf<object>()
  })
})
