import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { hasDuplicates } from '../src/hasDuplicates'
import { hasDuplicatesInIterable } from '../src/core/hasDuplicatesInIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

describe(hasDuplicates.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(hasDuplicates([1, 2, 3]), false, 'each once')
      assert.strictEqual(hasDuplicates([1, 2, 2, 3]), true, 'one twice')
    }).not.toThrow()
  })

  it('should give false for no value and for one', () => {
    expect(hasDuplicates([])).toBe(false)
    expect(hasDuplicates([undefined])).toBe(false)
  })

  it('should take null, undefined, NaN and the two zeros as a Set does', () => {
    expect(hasDuplicates([null, undefined])).toBe(false)
    expect(hasDuplicates([null, null])).toBe(true)
    expect(hasDuplicates([undefined, undefined])).toBe(true)
    expect(hasDuplicates([NaN, NaN])).toBe(true)
    expect(hasDuplicates([0, -0])).toBe(true)
    expect(hasDuplicates([1, '1'])).toBe(false)
  })

  it('should compare objects by reference', () => {
    const one = {}
    expect(hasDuplicates([one, {}])).toBe(false)
    expect(hasDuplicates([one, {}, one])).toBe(true)
  })

  it('should refuse a collection it has no form for', () => {
    const loose = hasDuplicates as (collection: object) => boolean
    expect(() => {
      return loose([1, 1].values())
    }).toThrow(new TypeError('hasDuplicates takes an array: an iterable goes to hasDuplicates.iterable.'))
    expect(() => {
      return loose(new Set([1]))
    }).toThrow(new TypeError('hasDuplicates takes an array, not a Set.'))
  })

  it('should carry its form for other iterables', () => {
    expect(hasDuplicates.iterable).toBe(hasDuplicatesInIterable)
  })

  it('should take a readonly array, and no other collection', () => {
    typeOnly(() => {
      expectTypeOf(hasDuplicates([1, 2] as const)).toEqualTypeOf<boolean>()
      // @ts-expect-error a Set has no duplicates
      hasDuplicates(new Set([1]))
      // @ts-expect-error a string has its own function
      hasDuplicates('ab')
      // @ts-expect-error an object
      hasDuplicates({ a: 1 })
    })
  })
})
