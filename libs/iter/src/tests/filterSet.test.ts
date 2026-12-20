import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterSet } from '../filterSet'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const keep: () => boolean

describe(filterSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filterSet(new Set([1, 2, 3]), (value) => {
          return value > 1
        }),
        new Set([2, 3])
      )
    }).not.toThrow()
  })
  it('should give a Set of the kept values', () => {
    const result = filterSet(new Set([1, 2, 3]), (value) => {
      return value > 1
    })
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual([2, 3])
  })
  it('should hand the callback (value, value, set)', () => {
    const container = new Set([1])
    const seen: unknown[][] = []
    filterSet(container, (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 1])
    expect(seen[0][2]).toBe(container)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterSet(set, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Set<number | string>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterSet(set, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Set<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterSet(readonlySet, keep)).toEqualTypeOf<Set<number>>()
        expectTypeOf(filterSet(ids, keep)).toEqualTypeOf<Set<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterSet(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        filterSet([1], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterSet(set, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterSet(set, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterSet(set, keep, { concurrency: 2 })
      })
    })
  })
})
