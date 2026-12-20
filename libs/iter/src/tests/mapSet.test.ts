import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapSet } from '../mapSet'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids

describe(mapSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapSet(new Set([1, 2, 3]), (value) => {
          return value * 10
        }),
        new Set([10, 20, 30])
      )
    }).not.toThrow()
  })
  it('should give a Set of the mapped values', () => {
    const result = mapSet(new Set([1, 2, 3]), (value) => {
      return value * 10
    })
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual([10, 20, 30])
  })
  it('should hand the callback (value, value, set)', () => {
    const container = new Set([1])
    const seen: unknown[][] = []
    mapSet(container, (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 1])
    expect(seen[0][2]).toBe(container)
  })
  it('should make values that map to the same one a single value', () => {
    const result = mapSet(new Set([1, 2, 3]), (value) => {
      return value % 2
    })
    expect([...result]).toEqual([1, 0])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapSet(set, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Set<string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapSet(readonlySet, String)).toEqualTypeOf<Set<string>>()
        expectTypeOf(mapSet(ids, String)).toEqualTypeOf<Set<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapSet(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        mapSet([1], String)

        // @ts-expect-error it takes no options
        mapSet(set, String, { concurrency: 2 })
      })
    })
  })
})
