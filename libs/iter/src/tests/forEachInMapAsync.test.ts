import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInMapAsync } from '../forEachInMapAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachInMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const seen: string[] = []
        await forEachInMapAsync(
          new Map([
            ['ann', 31],
            ['bo', 7],
          ]),
          async (age, name) => {
            seen.push(`${name}:${age}`)
          }
        )
        assert.deepStrictEqual(seen, ['ann:31', 'bo:7'], 'value, then key')
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the callback (value, key, map, ctx)', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const calls: unknown[][] = []
    await forEachInMapAsync(input, (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      [1, 'a', input, { stop: expect.any(Function) }],
      [2, 'b', input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[2] === input
      })
    ).toBe(true)
  })

  it('should hand the options on', async () => {
    await expect(forEachInMapAsync(new Map([['a', 1]]), String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachInMapAsync(map, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInMapAsync(map, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachInMapAsync(map, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInMapAsync(map, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInMapAsync(readonlyMap, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInMapAsync(ages, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachInMapAsync(map, (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachInMapAsync(map, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachInMapAsync(map, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        forEachInMapAsync([['a', 1]], visit)
        // @ts-expect-error the callback takes the values
        forEachInMapAsync(map, visitText)
        // @ts-expect-error concurrency is a number
        forEachInMapAsync(map, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachInMapAsync(map, visit, { limit: 2 })
      })
    })
  })
})
