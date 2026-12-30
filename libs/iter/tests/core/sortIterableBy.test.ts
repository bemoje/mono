import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortIterableBy } from '../../src/core/sortIterableBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const toNumber: () => number
declare const toText: () => string
declare const toObject: () => object
declare const toLater: () => Promise<number>

describe(sortIterableBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sortIterableBy(new Set(['ccc', 'a', 'bb']), {
          by: (word) => {
            return word.length
          },
          numeric: true,
        }),
        ['a', 'bb', 'ccc'],
        'by a number'
      )
    }).not.toThrow()
  })
  it('should give an array ordered by what the selector gives', () => {
    function* numbers() {
      yield 3
      yield 1
      yield 2
    }
    const result = sortIterableBy(numbers(), {
      by: (value) => {
        return -value
      },
      numeric: true,
    })
    expect(result).toEqual([3, 2, 1])
    expect(Array.isArray(result)).toBe(true)
  })
  it('should hand the callback (value, index)', () => {
    const calls: unknown[][] = []
    sortIterableBy(new Set(['a', 'b']), (...args) => {
      calls.push(args)
      return ''
    })
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should order by a later key the values that the earlier keys rank the same, each key as it says', () => {
    const calls: unknown[][] = []
    const result = sortIterableBy(
      new Set(['bb', 'c', 'aa']),
      {
        by: (word) => {
          return word.length
        },
        numeric: true,
        descending: true,
      },
      (...args) => {
        calls.push(args)
        return args[0]
      }
    )
    expect(result).toEqual(['aa', 'bb', 'c'])
    expect(calls).toEqual([
      ['bb', 0],
      ['c', 1],
      ['aa', 2],
    ])
  })

  it('should take the name of a property of the value as a key', () => {
    const bo = { name: 'Bo', age: 7 }
    const ann = { name: 'Ann', age: 31 }
    const youngAnn = { name: 'Ann', age: 5 }
    expect(
      sortIterableBy(new Set([bo, ann, youngAnn]), 'name', { by: 'age', numeric: true, descending: true })
    ).toEqual([ann, youngAnn, bo])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortIterableBy(numbers, (value) => {
            return value > 1
          })
        ).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy(numbers, String)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy(numbers, { by: BigInt, numeric: true })).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortIterableBy(numbers, {
            by: (value) => {
              return value > 1 ? new Date(value) : undefined
            },
            numeric: true,
          })
        ).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          sortIterableBy([2, 1] as const, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<(2 | 1)[]>()
        expectTypeOf(sortIterableBy(set, toText)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy(generator, toText)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy('ba', toText)).toEqualTypeOf<string[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortIterableBy(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return String(value)
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        sortIterableBy(1, toText)
        // @ts-expect-error a number needs numeric
        sortIterableBy(numbers, toNumber)
        // @ts-expect-error an object has no string to be ordered by
        sortIterableBy(numbers, toObject)
        // @ts-expect-error a sync form takes no promise
        sortIterableBy(numbers, toLater)
        // @ts-expect-error it takes no options
        sortIterableBy(numbers, toText, { concurrency: 2 })
      })
    })
  })
})
