import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapMapAsync } from '../mapMapAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapMapAsync(
            new Map([
              ['a', 1],
              ['b', 2],
              ['c', 3],
            ]),
            async (value) => {
              return value * 10
            }
          ),
          new Map([
            ['a', 10],
            ['b', 20],
            ['c', 30],
          ])
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give a Map of the mapped values', async () => {
    const result = await mapMapAsync(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      async (value) => {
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
  it('should hand the callback the map', async () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    await mapMapAsync(container, async (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })

  it('should hand the options on', async () => {
    await expect(mapMapAsync(new Map([['a', 1]]), String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapMapAsync(map, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(
          mapMapAsync(map, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Map<string, string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapMapAsync(readonlyMap, String)).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapMapAsync(ages, String)).toEqualTypeOf<Promise<Map<string, string>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapMapAsync(map, String, { concurrency: 2 })).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapMapAsync(map, String, {})).toEqualTypeOf<Promise<Map<string, string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        mapMapAsync([['a', 1]], String)
        // @ts-expect-error a mapper gets no stop context
        mapMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        mapMapAsync(map, String, { concurrency: '2' })
      })
    })
  })
})
