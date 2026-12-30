import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndices } from '../src/findIndices'
import { findIndicesInAsyncIterable } from '../src/core/findIndicesInAsyncIterable'
import { findIndicesInIterable } from '../src/core/findIndicesInIterable'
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

describe(findIndices.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        findIndices([1, 5, 2, 8], (value) => {
          return value > 1
        }),
        [1, 2, 3],
        'an array'
      )
      assert.deepStrictEqual(
        findIndices([1, 5], (value) => {
          return value > 5
        }),
        [],
        'none'
      )
    }).not.toThrow()
  })

  it('should hand an array to its form', () => {
    const input = [4, 1, 5]
    const calls: unknown[][] = []
    const result = findIndices(input, (...args) => {
      calls.push(args)
      return (args[0] as number) > 3
    })
    expect(result).toEqual([0, 2])
    expect(calls).toEqual([
      [4, 0, input],
      [1, 1, input],
      [5, 2, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
    expect(input).toEqual([4, 1, 5])
  })

  it('should refuse a collection it has no form for', () => {
    const loose = findIndices as (collection: object, predicate: () => boolean) => unknown
    const ok = () => {
      return true
    }
    expect(() => {
      return loose(generate(), ok)
    }).toThrow(new TypeError('findIndices takes an array: an iterable goes to findIndices.iterable.'))
    expect(() => {
      return loose(new Set([1]), ok)
    }).toThrow(new TypeError('findIndices takes an array, not a Set.'))
    expect(() => {
      return loose(new Map(), ok)
    }).toThrow(new TypeError('findIndices takes an array, not a Map.'))
  })

  it('should visit a hole as undefined, as its iterable form does', () => {
    const sparse: (number | undefined)[] = []
    sparse[1] = 1
    const isUndefined = (value: number | undefined) => {
      return value === undefined
    }
    expect(findIndices(sparse, isUndefined)).toEqual([0])
    expect([...findIndices.iterable(sparse, isUndefined)]).toEqual([0])
  })

  it('should carry its forms for other iterables', () => {
    expect(findIndices.iterable).toBe(findIndicesInIterable)
    expect(findIndices.asyncIterable).toBe(findIndicesInAsyncIterable)
  })

  describe('types', () => {
    it('should infer the result for an array', () => {
      typeOnly(() => {
        expectTypeOf(findIndices(numbers, keep)).toEqualTypeOf<number[]>()
        expectTypeOf(findIndices(readonlyNumbers, keep)).toEqualTypeOf<number[]>()
        expectTypeOf(findIndices([1, 2, 3] as const, keep)).toEqualTypeOf<number[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndices(mixed, (value, index, array) => {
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
        findIndices(map, keep)
        // @ts-expect-error a Set has its own function
        findIndices(set, keep)
        // @ts-expect-error a plain object has its own functions
        findIndices(record, keep)
        // @ts-expect-error an Iterable has its own function
        findIndices(iterable, keep)
        // @ts-expect-error a generator has its own function
        findIndices(generate(), keep)
        // @ts-expect-error a string has its own function
        findIndices('ab', keep)
        // @ts-expect-error the predicate gives a boolean
        findIndices(numbers, giveText)
        // @ts-expect-error it takes no options
        findIndices(numbers, keep, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(findIndices.iterable).toEqualTypeOf<typeof findIndicesInIterable>()
        expectTypeOf(findIndices.asyncIterable).toEqualTypeOf<typeof findIndicesInAsyncIterable>()
      })
    })
  })
})
