import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInMapAsync } from '../everyInMapAsync'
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

describe(everyInMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await everyInMapAsync(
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
          await everyInMapAsync(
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
    const result = await everyInMapAsync(input, async (...args) => {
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
    await expect(everyInMapAsync(new Map([['a', 1]]), Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyInMapAsync(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyInMapAsync(map, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInMapAsync(readonlyMap, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInMapAsync(ages, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyInMapAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInMapAsync(map, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        everyInMapAsync([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        everyInMapAsync(map, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyInMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        everyInMapAsync(map, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyInMapAsync(map, keep, { limit: 2 })
      })
    })
  })
})
