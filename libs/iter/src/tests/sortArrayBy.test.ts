import assert from 'node:assert'
import { expect } from 'vitest'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortArrayBy } from '../sortArrayBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const toNumber: () => number
declare const toBoolean: () => boolean
declare const toLater: () => Promise<number>

describe(sortArrayBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sortArrayBy(['ccc', 'a', 'bb'], (word) => {
          return word.length
        }),
        ['a', 'bb', 'ccc'],
        'by a number'
      )
      assert.deepStrictEqual(
        sortArrayBy(['b', 'c', 'a'], (word) => {
          return word
        }),
        ['a', 'b', 'c'],
        'by a string'
      )
      assert.deepStrictEqual(
        sortArrayBy([new Date(20), new Date(10)], (date) => {
          return date
        }),
        [new Date(10), new Date(20)],
        'by a Date'
      )
    }).not.toThrow()
  })
  it('should order the values by what the selector gives', () => {
    expect(
      sortArrayBy([3, 1, 2], (value) => {
        return -value
      })
    ).toEqual([3, 2, 1])
    expect(
      sortArrayBy(['b', 'c', 'a'], (value) => {
        return value
      })
    ).toEqual(['a', 'b', 'c'])
    expect(
      sortArrayBy([1, 2, 3], (value) => {
        return BigInt(-value)
      })
    ).toEqual([3, 2, 1])
    expect(
      sortArrayBy([1, 2, 3], (value) => {
        return new Date(-value)
      })
    ).toEqual([3, 2, 1])
  })
  it('should hand the callback (value, index, array)', () => {
    const array = ['a', 'b']
    const calls: unknown[][] = []
    sortArrayBy(array, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([
      ['a', 0, array],
      ['b', 1, array],
    ])
    expect(calls[0][2]).toBe(array)
  })
  it('should call the selector once for each element', () => {
    const array = [5, 3, 4, 1, 2, 9, 7, 8, 6]
    const select = vi.fn((value: number) => {
      return value
    })
    sortArrayBy(array, select)
    expect(select).toHaveBeenCalledTimes(array.length)
  })
  it('should give a new array and leave the input unchanged', () => {
    const array = [2, 1]
    const result = sortArrayBy(array, (value) => {
      return value
    })
    expect(result).toEqual([1, 2])
    expect(result).not.toBe(array)
    expect(array).toEqual([2, 1])
    const one = [1]
    expect(
      sortArrayBy(one, (value) => {
        return value
      })
    ).not.toBe(one)
  })
  it('should handle an empty input', () => {
    expect(
      sortArrayBy([], () => {
        return 0
      })
    ).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortArrayBy(numbers, (value) => {
            return value
          })
        ).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, String)).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, BigInt)).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortArrayBy(numbers, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayBy(readonlyNumbers, toNumber)).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortArrayBy([2, 1] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<(2 | 1)[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortArrayBy(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        sortArrayBy(new Set([1]), toNumber)
        // @ts-expect-error a boolean is no rank
        sortArrayBy(numbers, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortArrayBy(numbers, toLater)
        // @ts-expect-error it takes no options
        sortArrayBy(numbers, toNumber, { concurrency: 2 })
      })
    })
  })
})
