import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortSetBy } from '../sortSetBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const toNumber: () => number
declare const toBoolean: () => boolean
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
    const result = sortSetBy(input, (value) => {
      return -value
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
        // @ts-expect-error a boolean is no rank
        sortSetBy(set, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortSetBy(set, toLater)
        // @ts-expect-error it takes no options
        sortSetBy(set, toNumber, { concurrency: 2 })
      })
    })
  })
})
