import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapMap } from '../mapMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages

describe(mapMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapMap(
          new Map([
            ['a', 1],
            ['b', 2],
            ['c', 3],
          ]),
          (value) => {
            return value * 10
          }
        ),
        new Map([
          ['a', 10],
          ['b', 20],
          ['c', 30],
        ])
      )
    }).not.toThrow()
  })
  it('should give a Map of the mapped values', () => {
    const result = mapMap(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      (value) => {
        return value * 10
      }
    )
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['a', 10],
      ['b', 20],
      ['c', 30],
    ])
  })
  it('should hand the callback the map', () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    mapMap(container, (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapMap(map, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Map<string, string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapMap(readonlyMap, String)).toEqualTypeOf<Map<string, string>>()
        expectTypeOf(mapMap(ages, String)).toEqualTypeOf<Map<string, string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapMap(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        mapMap([['a', 1]], String)

        // @ts-expect-error it takes no options
        mapMap(map, String, { concurrency: 2 })
      })
    })
  })
})
