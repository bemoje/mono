import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterMap } from '../filterMap'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const keep: () => boolean

describe(filterMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filterMap(
          new Map([
            ['a', 1],
            ['b', 2],
            ['c', 3],
          ]),
          (value) => {
            return value > 1
          }
        ),
        new Map([
          ['b', 2],
          ['c', 3],
        ])
      )
    }).not.toThrow()
  })
  it('should give a Map of the kept entries', () => {
    const result = filterMap(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      (value) => {
        return value > 1
      }
    )
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['b', 2],
      ['c', 3],
    ])
  })
  it('should hand the callback the map', () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    filterMap(container, (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMap(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Map<string, number | string>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMap(map, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterMap(readonlyMap, keep)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filterMap(ages, keep)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterMap(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        filterMap([['a', 1]], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterMap(map, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterMap(map, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterMap(map, keep, { concurrency: 2 })
      })
    })
  })
})
