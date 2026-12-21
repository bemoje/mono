import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndicesAsync } from '../findIndicesAsync'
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
declare const keepLater: () => Promise<boolean>
declare const giveText: () => string

function* generate() {
  yield 1
}

describe(findIndicesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await findIndicesAsync([1, 5, 2, 8], async (value) => {
            return value > 1
          }),
          [1, 2, 3],
          'an array'
        )
        assert.deepStrictEqual(
          await findIndicesAsync([1, 5], async (value) => {
            return value > 5
          }),
          [],
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand an array to its form', async () => {
    const input = [4, 1, 5]
    const calls: unknown[][] = []
    const result = await findIndicesAsync(input, (...args) => {
      calls.push(args)
      return Promise.resolve((args[0] as number) > 3)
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

  it('should hand the options on to its form', async () => {
    const ok = () => {
      return true
    }
    await expect(findIndicesAsync([1], ok, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  it('should refuse a collection it has no form for', async () => {
    const loose = findIndicesAsync as (collection: object, predicate: () => boolean) => Promise<unknown>
    const ok = () => {
      return true
    }
    await expect(loose(new Set([1]), ok)).rejects.toThrow(new TypeError('findIndicesAsync does not take a Set.'))
    await expect(loose(new Map(), ok)).rejects.toThrow(new TypeError('findIndicesAsync does not take a Map.'))
  })

  describe('types', () => {
    it('should infer the result for an array', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesAsync(numbers, keep)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(findIndicesAsync(readonlyNumbers, keepLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(findIndicesAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesAsync(numbers, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(findIndicesAsync(numbers, keep, {})).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void findIndicesAsync(mixed, (value, index, array) => {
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
        void findIndicesAsync(map, keep)
        // @ts-expect-error a Set is no array
        void findIndicesAsync(set, keep)
        // @ts-expect-error a plain object is no array
        void findIndicesAsync(record, keep)
        // @ts-expect-error an Iterable is no array
        void findIndicesAsync(iterable, keep)
        // @ts-expect-error a generator is no array
        void findIndicesAsync(generate(), keep)
        // @ts-expect-error a string is no array
        void findIndicesAsync('ab', keep)
        // @ts-expect-error the predicate gives a boolean
        void findIndicesAsync(numbers, giveText)
        // @ts-expect-error concurrency is a number
        void findIndicesAsync(numbers, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        void findIndicesAsync(numbers, keep, { limit: 2 })
      })
    })
  })
})
