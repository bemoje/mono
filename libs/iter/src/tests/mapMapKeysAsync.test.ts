import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapMapKeysAsync } from '../mapMapKeysAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapMapKeysAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapMapKeysAsync(
            new Map([
              ['a', 1],
              ['b', 2],
              ['c', 3],
            ]),
            async (key) => {
              return key.toUpperCase()
            }
          ),
          new Map([
            ['A', 1],
            ['B', 2],
            ['C', 3],
          ])
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give a Map of the mapped keys', async () => {
    const result = await mapMapKeysAsync(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      async (key) => {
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
  it('should hand the callback the map', async () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    await mapMapKeysAsync(container, async (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })
  it('should let a later entry win over an earlier one of the same new key', async () => {
    const result = await mapMapKeysAsync(
      new Map([
        ['a', 1],
        ['b', 2],
      ]),
      async () => {
        return 'x'
      }
    )
    expect([...result]).toEqual([['x', 2]])
  })

  it('should hand the options on', async () => {
    await expect(mapMapKeysAsync(new Map([['a', 1]]), String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapMapKeysAsync(map, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<Map<number, number>>>()
        expectTypeOf(
          mapMapKeysAsync(map, async (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<Map<number, number>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapMapKeysAsync(readonlyMap, String)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(mapMapKeysAsync(ages, String)).toEqualTypeOf<Promise<Map<string, number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapMapKeysAsync(map, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapMapKeysAsync(map, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<Map<string, number>>
        >()
        expectTypeOf(mapMapKeysAsync(map, String, {})).toEqualTypeOf<Promise<Map<string, number>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        mapMapKeysAsync([['a', 1]], String)
        // @ts-expect-error a mapper gets no stop context
        mapMapKeysAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        mapMapKeysAsync(map, String, { concurrency: '2' })
      })
    })
  })
})
