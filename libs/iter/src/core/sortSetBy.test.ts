import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortSetBy } from './sortSetBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const toNumber: () => number
declare const toObject: () => object
declare const toLater: () => Promise<number>

describe(sortSetBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...sortSetBy(new Set(['ccc', 'a', 'bb']), (word) => {
            return word.length
          }),
        ],
        ['a', 'bb', 'ccc'],
        'by a number'
      )
    }).not.toThrow()
  })
  it('should give a Set ordered by what the selector gives', () => {
    const input = new Set([3, 1, 2])
    const result = sortSetBy(input, {
      by: (value) => {
        return -value
      },
      numeric: true,
    })
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual([3, 2, 1])
    expect([...input]).toEqual([3, 1, 2])
  })
  it('should hand the callback (value, value, set)', () => {
    const set = new Set(['a'])
    const calls: unknown[][] = []
    sortSetBy(set, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([['a', 'a', set]])
    expect(calls[0][2]).toBe(set)
  })

  it('should order by a later key the values that the earlier keys rank the same, each key as it says', () => {
    const set = new Set(['bb', 'c', 'aa'])
    const calls: unknown[][] = []
    const result = sortSetBy(
      set,
      {
        by: (word) => {
          return word.length
        },
        descending: true,
      },
      (...args) => {
        calls.push(args)
        return args[0]
      }
    )
    expect([...result]).toEqual(['aa', 'bb', 'c'])
    expect(calls).toEqual([
      ['bb', 'bb', set],
      ['c', 'c', set],
      ['aa', 'aa', set],
    ])
  })

  it('should take the name of a property of the value as a key', () => {
    const bo = { name: 'Bo', age: 7 }
    const ann = { name: 'Ann', age: 31 }
    const youngAnn = { name: 'Ann', age: 5 }
    expect([
      ...sortSetBy(new Set([bo, ann, youngAnn]), 'name', { by: 'age', numeric: true, descending: true }),
    ]).toEqual([ann, youngAnn, bo])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortSetBy(set, (value) => {
            return value
          })
        ).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortSetBy(set, String)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortSetBy(set, BigInt)).toEqualTypeOf<Set<number>>()
        expectTypeOf(
          sortSetBy(set, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Set<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortSetBy(readonlySet, toNumber)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortSetBy(ids, toNumber)).toEqualTypeOf<Set<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortSetBy(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        sortSetBy([1], toNumber)
        // @ts-expect-error an object has no string to be ordered by
        sortSetBy(set, toObject)
        // @ts-expect-error a sync form takes no promise
        sortSetBy(set, toLater)
        // @ts-expect-error it takes no options
        sortSetBy(set, toNumber, { concurrency: 2 })
      })
    })
  })
})
