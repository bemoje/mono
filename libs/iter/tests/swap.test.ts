import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { swap } from '../src/swap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

describe(swap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(swap(['a', 'b', 'c', 'd'], 0, 2), ['c', 'b', 'a', 'd'])
    }).not.toThrow()
  })

  it('should swap the first and the last, in either order', () => {
    expect(swap([1, 2, 3], 0, 2)).toEqual([3, 2, 1])
    expect(swap([1, 2, 3], 2, 0)).toEqual([3, 2, 1])
  })

  it('should give a copy and leave the input as it is, for equal indices too', () => {
    const input = Object.freeze([1, 2, 3])
    expect(swap(input, 0, 1)).toEqual([2, 1, 3])
    const same = swap(input, 1, 1)
    expect(same).toEqual([1, 2, 3])
    expect(same).not.toBe(input)
    expect(input).toEqual([1, 2, 3])
  })

  it('should throw for an index that is not in the array, as either of the two', () => {
    for (const index of [-1, 3, 0.5, NaN, Infinity]) {
      const error = new RangeError(`swap takes an index in the array, of length 3, got ${index}.`)
      expect(() => {
        return swap([1, 2, 3], index, 0)
      }).toThrow(error)
      expect(() => {
        return swap([1, 2, 3], 0, index)
      }).toThrow(error)
    }
    expect(() => {
      return swap([], 0, 0)
    }).toThrow(RangeError)
  })

  it('should refuse another collection', () => {
    const loose = swap as (collection: object, from: number, to: number) => unknown
    expect(() => {
      return loose(new Set([1, 2]), 0, 1)
    }).toThrow(new TypeError('swap takes an array, not a Set.'))
  })

  it('should type the copy by the values, and take only an array', () => {
    typeOnly(() => {
      expectTypeOf(swap([1, 'a'], 0, 1)).toEqualTypeOf<(string | number)[]>()
      expectTypeOf(swap([1, 'a'] as const, 0, 1)).toEqualTypeOf<(1 | 'a')[]>()
      // @ts-expect-error a string
      swap('ab', 0, 1)
      // @ts-expect-error an object
      swap({ a: 1 }, 0, 1)
    })
  })
})
