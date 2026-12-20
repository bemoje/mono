import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceRightMapAsync } from '../reduceRightMapAsync'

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

describe(reduceRightMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceRightMapAsync(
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
          await reduceRightMapAsync(
            new Map([
              ['ann', 31],
              ['bo', 7],
            ]),
            async (text, age, name) => {
              return `${text}${name}:${age} `
            },
            ''
          ),
          'bo:7 ann:31 ',
          'with a first value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should reduce from the last entry to the first', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const seen: number[] = []
    const result = await reduceRightMapAsync(input, (accumulator, value) => {
      seen.push(value)
      return accumulator * 10 + value
    })
    expect(result).toBe(321)
    expect(seen).toEqual([2, 1])
  })
  it('should hand the reducer (accumulator, value, key, map, ctx)', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = await reduceRightMapAsync(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 3, 'c', input, { stop: expect.any(Function) }],
      [3, 2, 'b', input, { stop: expect.any(Function) }],
      [5, 1, 'a', input, { stop: expect.any(Function) }],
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
        expectTypeOf(reduceRightMapAsync(map, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceRightMapAsync(map, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceRightMapAsync(map, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceRightMapAsync(map, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightMapAsync(readonlyMap, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceRightMapAsync(ages, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightMapAsync(map, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return accumulator
        })
        reduceRightMapAsync(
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
          reduceRightMapAsync(map, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceRightMapAsync(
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
        reduceRightMapAsync([['a', 1]], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightMapAsync(map, toText)
        // @ts-expect-error it takes no options
        reduceRightMapAsync(map, toText, '', { concurrency: 2 })
      })
    })
  })
})
