import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyMapAsync } from '../everyMapAsync'
import { expectTypeOf } from 'vitest'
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
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(everyMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await everyMapAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (value) => {
              return value > 0
            }
          ),
          true,
          'all above 0'
        )
        assert.strictEqual(
          await everyMapAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (value) => {
              return value > 1
            }
          ),
          false,
          'not all above 1'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand the callback the map', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const calls: unknown[][] = []
    const result = await everyMapAsync(input, async (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(everyMapAsync(new Map([['a', 1]]), Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyMapAsync(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyMapAsync(map, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyMapAsync(readonlyMap, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyMapAsync(ages, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyMapAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyMapAsync(map, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        everyMapAsync([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        everyMapAsync(map, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        everyMapAsync(map, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyMapAsync(map, keep, { limit: 2 })
      })
    })
  })
})
