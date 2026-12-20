import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterMapAsync } from '../filterMapAsync'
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

describe(filterMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterMapAsync(
            new Map([
              ['a', 1],
              ['b', 2],
              ['c', 3],
            ]),
            async (value) => {
              return value > 1
            }
          ),
          new Map([
            ['b', 2],
            ['c', 3],
          ])
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give a Map of the kept entries', async () => {
    const result = await filterMapAsync(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      async (value) => {
        return value > 1
      }
    )
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['b', 2],
      ['c', 3],
    ])
  })
  it('should hand the callback the map', async () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    await filterMapAsync(container, async (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
    expect(seen[0][3]).toEqual({ stop: expect.any(Function) })
  })

  it('should hand the options on', async () => {
    await expect(filterMapAsync(new Map([['a', 1]]), Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapAsync(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(
          filterMapAsync(map, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Map<string, number | string>>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapAsync(map, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<Map<string, number | string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterMapAsync(readonlyMap, keep)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(filterMapAsync(ages, keep)).toEqualTypeOf<Promise<Map<string, number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapAsync(map, async (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<Map<string, number | string>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterMapAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<Map<string, number | string>>
        >()
        expectTypeOf(filterMapAsync(map, keep, {})).toEqualTypeOf<Promise<Map<string, number | string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        filterMapAsync([['a', 1]], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterMapAsync(map, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterMapAsync(map, keep, { concurrency: '2' })
      })
    })
  })
})
