import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sort } from '../src/sort'
import { sortedInsertionIndex } from '../src/sortedInsertionIndex'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const anything: any

const ascending = (a: number, b: number) => {
  return a - b
}

describe(sortedInsertionIndex.name, () => {
  it('examples', () => {
    expect(() => {
      const names = ['Ann', 'Cy']
      assert.deepStrictEqual(names.toSpliced(sortedInsertionIndex(names, 'Bo'), 0, 'Bo'), ['Ann', 'Bo', 'Cy'])
      assert.strictEqual(sortedInsertionIndex([1, 2, 3, 5, 6], 4, ascending), 3, 'numbers need a comparator')
    }).not.toThrow()
  })

  it('should give 0 for an empty array', () => {
    expect(sortedInsertionIndex([], 'a')).toBe(0)
    expect(sortedInsertionIndex<number>([], 10, ascending)).toBe(0)
  })

  it('should give the first, a middle and the last index', () => {
    const array = [5, 10, 15]
    expect(sortedInsertionIndex(array, 2, ascending)).toBe(0)
    expect(sortedInsertionIndex(array, 12, ascending)).toBe(2)
    expect(sortedInsertionIndex(array, 20, ascending)).toBe(3)
  })

  it('should go after the values that are equal', () => {
    expect(sortedInsertionIndex([5, 5, 10], 5, ascending)).toBe(2)
    expect(sortedInsertionIndex([1, 5, 5], 5, ascending)).toBe(3)
  })

  it('should follow the comparator, also for objects and a descending order', () => {
    const byAge = (a: { age: number }, b: { age: number }) => {
      return a.age - b.age
    }
    expect(sortedInsertionIndex([{ age: 1 }, { age: 3 }], { age: 2 }, byAge)).toBe(1)
    const descending = (a: number, b: number) => {
      return b - a
    }
    expect(sortedInsertionIndex([9, 5, 1], 6, descending)).toBe(1)
  })

  it('should go by code unit with no comparator', () => {
    expect(sortedInsertionIndex(['Z', 'a'], 'B')).toBe(0)
    expect(sortedInsertionIndex(['Z', 'a'], 'ä')).toBe(2)
    expect(sortedInsertionIndex([false, null], true)).toBe(2)
  })

  it('should keep undefined last, and never hand it to the comparator', () => {
    expect(sortedInsertionIndex(['a', undefined], 'z')).toBe(1)
    expect(sortedInsertionIndex(['a', 'z', undefined], undefined)).toBe(3)
    const seen: unknown[] = []
    const compare = (a: number | undefined, b: number | undefined) => {
      seen.push(a, b)
      return Number(a) - Number(b)
    }
    expect(sortedInsertionIndex([1, undefined, undefined], 2, compare)).toBe(1)
    expect(seen).not.toContain(undefined)
  })

  it('should keep the order that sort gives, for each value that is inserted', () => {
    const words = ['b', '10', '9', '', 'B', 'undefined', undefined, null, true, 'b']
    let sorted: (string | boolean | null | undefined)[] = []
    for (const word of words) {
      sorted = sorted.toSpliced(sortedInsertionIndex(sorted, word), 0, word)
    }
    expect(sorted).toEqual(sort(words))
  })

  it('should compare no more often than a binary search does', () => {
    let count = 0
    const numbers = Array.from({ length: 1000 }, (_, index) => {
      return index
    })
    sortedInsertionIndex(numbers, 700, (a, b) => {
      count++
      return a - b
    })
    expect(count).toBeLessThanOrEqual(10)
  })

  it('should refuse another collection', () => {
    const loose = sortedInsertionIndex as (collection: object, value: unknown) => unknown
    expect(() => {
      return loose(new Set(['a']), 'b')
    }).toThrow(new TypeError('sortedInsertionIndex takes an array, not a Set.'))
  })

  it('should need a comparator for what sort needs one for', () => {
    typeOnly(() => {
      expectTypeOf(sortedInsertionIndex(['a'] as const, 'a')).toEqualTypeOf<number>()
      sortedInsertionIndex([1, 2] as const, 2, (a, b) => {
        expectTypeOf(a).toEqualTypeOf<1 | 2>()
        return a - b
      })
      // @ts-expect-error numbers
      sortedInsertionIndex([1, 2], 2)
      // @ts-expect-error bigints
      sortedInsertionIndex([1n], 2n)
      // @ts-expect-error Dates
      sortedInsertionIndex([new Date()], new Date())
      // @ts-expect-error objects
      sortedInsertionIndex([{ a: 1 }], { a: 2 })
      // @ts-expect-error a value of another type
      sortedInsertionIndex(['a'], 1)
      const words: string[] = []
      // @ts-expect-error a value that may be a number, though the array holds none
      sortedInsertionIndex(words, 'a' as string | number)
      // @ts-expect-error the same for an empty array
      sortedInsertionIndex([], 1)
      expectTypeOf(sortedInsertionIndex(words, 'a' as string | null)).toEqualTypeOf<number>()
      expectTypeOf(sortedInsertionIndex([true, null], false)).toEqualTypeOf<number>()
      expectTypeOf(sortedInsertionIndex(anything, 'a')).toEqualTypeOf<number>()
    })
  })
})
