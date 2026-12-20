import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapMapKeys } from '../mapMapKeys'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages

describe(mapMapKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapMapKeys(
          new Map([
            ['a', 1],
            ['b', 2],
            ['c', 3],
          ]),
          (key) => {
            return key.toUpperCase()
          }
        ),
        new Map([
          ['A', 1],
          ['B', 2],
          ['C', 3],
        ])
      )
    }).not.toThrow()
  })
  it('should give a Map of the mapped keys', () => {
    const result = mapMapKeys(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      (key) => {
        return key.toUpperCase()
      }
    )
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['A', 1],
      ['B', 2],
      ['C', 3],
    ])
  })
  it('should hand the callback the map', () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    mapMapKeys(container, (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })
  it('should let a later entry win over an earlier one of the same new key', () => {
    const result = mapMapKeys(
      new Map([
        ['a', 1],
        ['b', 2],
      ]),
      () => {
        return 'x'
      }
    )
    expect([...result]).toEqual([['x', 2]])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapMapKeys(map, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Map<number, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapMapKeys(readonlyMap, String)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(mapMapKeys(ages, String)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapMapKeys(map, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        mapMapKeys([['a', 1]], String)

        // @ts-expect-error it takes no options
        mapMapKeys(map, String, { concurrency: 2 })
      })
    })
  })
})
