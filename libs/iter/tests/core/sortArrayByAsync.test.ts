import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortArrayByAsync } from '../../src/core/sortArrayByAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const toNumber: () => number
declare const toTextLater: () => Promise<string>
declare const toDateLater: () => Promise<Date>
declare const toBooleanLater: () => Promise<boolean>
declare const toObject: () => Promise<object>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => string

describe(sortArrayByAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await sortArrayByAsync(['cc', 'A', 'bb'], async (word) => {
            return word.toLowerCase()
          }),
          ['A', 'bb', 'cc'],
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
      await sortArrayByAsync(
        [3, 1, 2],
        (value) => {
          return ranked(-value)
        },
        { numeric: true }
      )
    ).toEqual([3, 2, 1])
    expect(
      await sortArrayByAsync(['b', 'a'], (value) => {
        return value
      })
    ).toEqual(['a', 'b'])
    expect(
      await sortArrayByAsync(
        [1, 2],
        async (value) => {
          return new Date(-value)
        },
        { numeric: true }
      )
    ).toEqual([2, 1])
  })
  it('should hand the callback (value, index, array)', async () => {
    const array = ['a', 'b']
    const calls: unknown[][] = []
    await sortArrayByAsync(array, (...args) => {
      calls.push(args)
      return ''
    })
    expect(calls).toEqual([
      ['a', 0, array],
      ['b', 1, array],
    ])
    expect(calls[0][2]).toBe(array)
  })
  it('should give a new array and leave the input unchanged', async () => {
    const array = ['b', 'a']
    const result = await sortArrayByAsync(array, (value) => {
      return value
    })
    expect(result).toEqual(['a', 'b'])
    expect(result).not.toBe(array)
    expect(array).toEqual(['b', 'a'])
    const one = ['a']
    expect(
      await sortArrayByAsync(one, (value) => {
        return value
      })
    ).not.toBe(one)
  })
  it('should hand the options on', async () => {
    await expect(sortArrayByAsync([1], String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  it('should compare the ranks by their strings with no method, as toSorted does', async () => {
    const mixed = ['10', '9', '100', 'b', 'B', true, null]
    expect(
      await sortArrayByAsync(mixed, async (value) => {
        return value
      })
    ).toEqual(mixed.toSorted())
  })
  it('should compare the ranks as the options say', async () => {
    const itself = async <T>(value: T) => {
      return value
    }
    expect(await sortArrayByAsync([10, 9, 100], itself, { numeric: true })).toEqual([9, 10, 100])
    expect(await sortArrayByAsync([10, 9, 100], itself, { numeric: true, descending: true })).toEqual([100, 10, 9])
    expect(await sortArrayByAsync([Number.NaN, 2, 1], itself, { numeric: true })).toEqual([1, 2, Number.NaN])
    expect(await sortArrayByAsync(['file10', 'file2'], itself, { natural: true })).toEqual(['file2', 'file10'])
    expect(await sortArrayByAsync(['z', 'ä', 'a'], itself, { locale: 'de' })).toEqual(['a', 'ä', 'z'])
    expect(await sortArrayByAsync(['a', 'c', 'b'], itself, { descending: true, concurrency: 2 })).toEqual([
      'c',
      'b',
      'a',
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortArrayByAsync(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(
            numbers,
            async (value) => {
              return BigInt(value)
            },
            { numeric: true }
          )
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(
            numbers,
            async (value) => {
              return value > 1 ? new Date(value) : undefined
            },
            { numeric: true }
          )
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayByAsync(readonlyNumbers, toTextLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync([2, 1] as const, (value) => {
            return String(value)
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
          return String(value)
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayByAsync(numbers, toTextLater, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortArrayByAsync(numbers, toTextLater, {})).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take the method that fits what the selector gives', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayByAsync(numbers, toNumber, { numeric: true })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortArrayByAsync(numbers, toDateLater, { numeric: true, concurrency: 2 })).toEqualTypeOf<
          Promise<number[]>
        >()
        expectTypeOf(sortArrayByAsync(numbers, toTextLater, { natural: true })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortArrayByAsync(numbers, toTextLater, { locale: 'da', descending: true })).toEqualTypeOf<
          Promise<number[]>
        >()
        expectTypeOf(sortArrayByAsync(numbers, toBooleanLater, { descending: true })).toEqualTypeOf<
          Promise<number[]>
        >()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        sortArrayByAsync(new Set([1]), toTextLater)
        // @ts-expect-error a number needs numeric
        sortArrayByAsync(numbers, toNumber)
        // @ts-expect-error a Date needs numeric, also with other options
        sortArrayByAsync(numbers, toDateLater, { concurrency: 2, descending: true })
        // @ts-expect-error an object has no string to be ordered by
        sortArrayByAsync(numbers, toObject)
        // @ts-expect-error a selector gets no stop context
        sortArrayByAsync(numbers, withStop)
        // @ts-expect-error numeric is for a number, a bigint or a Date
        sortArrayByAsync(numbers, toTextLater, { numeric: true })
        // @ts-expect-error natural is for a string
        sortArrayByAsync(numbers, toNumber, { natural: true })
        // @ts-expect-error locale is for a string
        sortArrayByAsync(numbers, toNumber, { locale: 'da' })
        // @ts-expect-error the ranks are compared as numeric or as natural, not both
        sortArrayByAsync(numbers, toTextLater, { numeric: true, natural: true })
        // @ts-expect-error concurrency is a number
        sortArrayByAsync(numbers, toTextLater, { concurrency: '2' })
      })
    })
  })
})
