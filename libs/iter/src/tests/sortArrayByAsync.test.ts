import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortArrayByAsync } from '../sortArrayByAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => number

describe(sortArrayByAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await sortArrayByAsync(['ccc', 'a', 'bb'], async (word) => {
            return word.length
          }),
          ['a', 'bb', 'ccc'],
          'by an awaited rank'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should order the values by what the selector gives, awaited', async () => {
    const ranked = (rank: number) => {
      return Promise.resolve().then(() => {
        return rank
      })
    }
    expect(
      await sortArrayByAsync([3, 1, 2], (value) => {
        return ranked(-value)
      })
    ).toEqual([3, 2, 1])
    expect(
      await sortArrayByAsync(['b', 'a'], (value) => {
        return value
      })
    ).toEqual(['a', 'b'])
    expect(
      await sortArrayByAsync([1, 2], async (value) => {
        return new Date(-value)
      })
    ).toEqual([2, 1])
  })
  it('should hand the callback (value, index, array)', async () => {
    const array = ['a', 'b']
    const calls: unknown[][] = []
    await sortArrayByAsync(array, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([
      ['a', 0, array],
      ['b', 1, array],
    ])
    expect(calls[0][2]).toBe(array)
  })
  it('should give a new array and leave the input unchanged', async () => {
    const array = [2, 1]
    const result = await sortArrayByAsync(array, (value) => {
      return value
    })
    expect(result).toEqual([1, 2])
    expect(result).not.toBe(array)
    expect(array).toEqual([2, 1])
    const one = [1]
    expect(
      await sortArrayByAsync(one, (value) => {
        return value
      })
    ).not.toBe(one)
  })
  it('should hand the options on', async () => {
    await expect(sortArrayByAsync([1], String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortArrayByAsync(numbers, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(numbers, async (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(numbers, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayByAsync(readonlyNumbers, toNumber)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync([2, 1] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<(2 | 1)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortArrayByAsync(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayByAsync(numbers, toNumber, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortArrayByAsync(numbers, toNumber, {})).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        sortArrayByAsync(new Set([1]), toNumber)
        // @ts-expect-error a boolean is no rank
        sortArrayByAsync(numbers, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortArrayByAsync(numbers, withStop)
        // @ts-expect-error concurrency is a number
        sortArrayByAsync(numbers, toNumber, { concurrency: '2' })
      })
    })
  })
})
