import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndex } from '../src/findIndex'
import { findIndexInAsyncIterable } from '../src/core/findIndexInAsyncIterable'
import { findIndexInIterable } from '../src/core/findIndexInIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const mixed: (number | string)[]
declare const map: Map<string, number>
declare const set: Set<number>
declare const record: { a: number; b: string }
declare const iterable: Iterable<number>
declare const keep: () => boolean
declare const giveText: () => string

function* generate() {
  yield 1
}

describe(findIndex.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        findIndex([1, 5, 2, 8], (value) => {
          return value > 1
        }),
        1,
        'an array'
      )
      assert.deepStrictEqual(
        findIndex([1, 5], (value) => {
          return value > 5
        }),
        -1,
        'none'
      )
    }).not.toThrow()
  })

  it('should hand an array to its form', () => {
    const input = [4, 1, 5]
    const calls: unknown[][] = []
    const result = findIndex(input, (...args) => {
      calls.push(args)
      return (args[0] as number) < 4
    })
    expect(result).toBe(1)
    expect(calls).toEqual([
      [4, 0, input],
      [1, 1, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
    expect(input).toEqual([4, 1, 5])
  })

  it('should visit a hole, as the native findIndex does', () => {
    const sparse: (number | undefined)[] = [1]
    sparse[2] = 3
    expect(
      findIndex(sparse, (value) => {
        return value === undefined
      })
    ).toBe(1)
  })

  it('should refuse a collection it has no form for', () => {
    const loose = findIndex as (collection: object, predicate: () => boolean) => unknown
    const ok = () => {
      return true
    }
    expect(() => {
      return loose(generate(), ok)
    }).toThrow(new TypeError('findIndex takes an array: an iterable goes to findIndex.iterable.'))
    expect(() => {
      return loose(new Set([1]), ok)
    }).toThrow(new TypeError('findIndex takes an array, not a Set.'))
    expect(() => {
      return loose(new Map(), ok)
    }).toThrow(new TypeError('findIndex takes an array, not a Map.'))
    expect(() => {
      return loose({ a: 1 }, ok)
    }).toThrow(new TypeError('findIndex takes an array, not a plain object.'))
  })

  it('should carry its forms for other iterables', () => {
    expect(findIndex.iterable).toBe(findIndexInIterable)
    expect(findIndex.asyncIterable).toBe(findIndexInAsyncIterable)
  })

  describe('types', () => {
    it('should infer the result for an array', () => {
      typeOnly(() => {
        expectTypeOf(findIndex(numbers, keep)).toEqualTypeOf<number>()
        expectTypeOf(findIndex(readonlyNumbers, keep)).toEqualTypeOf<number>()
        expectTypeOf(findIndex([1, 2, 3] as const, keep)).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndex(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Map has its own functions
        findIndex(map, keep)
        // @ts-expect-error a Set has its own function
        findIndex(set, keep)
        // @ts-expect-error a plain object has its own functions
        findIndex(record, keep)
        // @ts-expect-error an Iterable has its own function
        findIndex(iterable, keep)
        // @ts-expect-error a generator has its own function
        findIndex(generate(), keep)
        // @ts-expect-error a string has its own function
        findIndex('ab', keep)
        // @ts-expect-error the predicate gives a boolean
        findIndex(numbers, giveText)
        // @ts-expect-error it takes no options
        findIndex(numbers, keep, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(findIndex.iterable).toEqualTypeOf<typeof findIndexInIterable>()
        expectTypeOf(findIndex.asyncIterable).toEqualTypeOf<typeof findIndexInAsyncIterable>()
      })
    })
  })
})
