import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortIterable } from '../../src/core/sortIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const compare: () => number
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(sortIterable(new Set(['c', 'a', 'b'])), ['a', 'b', 'c'], 'ascending')
      assert.deepStrictEqual(
        sortIterable([3, 1, 2], (a, b) => {
          return b - a
        }),
        [3, 2, 1],
        'by a comparator'
      )
      assert.deepStrictEqual(sortIterable([true, 'b', null]), ['b', null, true], 'by the string of each value')
    }).not.toThrow()
  })
  it('should order the values by the comparator', () => {
    expect(
      sortIterable([3, 1, 2], (a, b) => {
        return b - a
      })
    ).toEqual([3, 2, 1])
    expect(
      sortIterable(new Set(['bb', 'a', 'ccc']), (a, b) => {
        return a.length - b.length
      })
    ).toEqual(['a', 'bb', 'ccc'])
  })
  it('should order as toSorted does with no comparator', () => {
    // @ts-expect-error numbers need a comparator, but the order is the native one
    expect(sortIterable([10, 9, 1])).toEqual([1, 10, 9])
    expect(sortIterable(['b', undefined, 'a'])).toEqual(['a', 'b', undefined])
  })
  it('should keep equal elements in their order', () => {
    const items = [
      { rank: 1, id: 'a' },
      { rank: 0, id: 'b' },
      { rank: 1, id: 'c' },
      { rank: 0, id: 'd' },
    ]
    const ids = sortIterable(items, (a, b) => {
      return a.rank - b.rank
    }).map((item) => {
      return item.id
    })
    expect(ids).toEqual(['b', 'd', 'a', 'c'])
  })
  it('should give a new array and leave the input unchanged', () => {
    const input = ['c', 'a', 'b']
    const result = sortIterable(input)
    expect(result).not.toBe(input)
    expect(input).toEqual(['c', 'a', 'b'])
    const one = ['a']
    expect(sortIterable(one)).not.toBe(one)
  })
  it('should handle an empty input', () => {
    expect(sortIterable([])).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortIterable(['b', undefined, null])).toEqualTypeOf<(string | null | undefined)[]>()
        expectTypeOf(
          sortIterable(numbers, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortIterable(['b', 'a'] as const)).toEqualTypeOf<('a' | 'b')[]>()
        expectTypeOf(sortIterable(set, compare)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterable(generator, compare)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterable('ba')).toEqualTypeOf<string[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortIterable(numbers, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        sortIterable(1)
        // @ts-expect-error numbers need a comparator
        sortIterable(numbers)
        // @ts-expect-error Dates need a comparator
        sortIterable([new Date()])
        // @ts-expect-error objects need a comparator
        sortIterable([{ x: 1 }])
        // @ts-expect-error the comparator gives a number
        sortIterable(numbers, compareText)
        // @ts-expect-error a comparator is never awaited
        sortIterable(numbers, compareLater)
        // @ts-expect-error it takes no options
        sortIterable(numbers, compare, { concurrency: 2 })
      })
    })
  })
})
