import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceMapAsync } from '../reduceMapAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceMapAsync(
            new Map([
              ['ann', 31],
              ['bo', 7],
            ]),
            async (sum, age) => {
              return sum + age
            }
          ),
          38,
          'with no first value'
        )
        assert.strictEqual(
          await reduceMapAsync(
            new Map([
              ['ann', 31],
              ['bo', 7],
            ]),
            async (text, age, name) => {
              return `${text}${name}:${age} `
            },
            ''
          ),
          'ann:31 bo:7 ',
          'with a first value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the reducer (accumulator, value, key, map, ctx)', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = await reduceMapAsync(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 'a', input, { stop: expect.any(Function) }],
      [1, 2, 'b', input, { stop: expect.any(Function) }],
      [3, 3, 'c', input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
    expect(calls[0]?.[4]).toBe(calls[1]?.[4])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceMapAsync(map, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceMapAsync(map, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceMapAsync(map, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceMapAsync(map, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceMapAsync(readonlyMap, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceMapAsync(ages, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceMapAsync(map, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return accumulator
        })
        reduceMapAsync(
          map,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceMapAsync(map, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceMapAsync(
            map,
            (accumulator, value, key, container, ctx) => {
              ctx.stop()
              return accumulator
            },
            ''
          )
        ).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        reduceMapAsync([['a', 1]], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceMapAsync(map, toText)
        // @ts-expect-error it takes no options
        reduceMapAsync(map, toText, '', { concurrency: 2 })
      })
    })
  })
})
