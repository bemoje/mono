import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceRightSetAsync } from '../reduceRightSetAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceRightSetAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceRightSetAsync(new Set([1, 2, 3]), async (sum, value) => {
            return sum + value
          }),
          6,
          'with no first value'
        )
        assert.strictEqual(
          await reduceRightSetAsync(
            new Set([1, 2, 3]),
            async (text, value) => {
              return `${text}${value}`
            },
            ''
          ),
          '321',
          'with a first value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should reduce from the last value to the first', async () => {
    const input = new Set([1, 2, 3])
    const seen: number[] = []
    const result = await reduceRightSetAsync(input, (accumulator, value) => {
      seen.push(value)
      return accumulator * 10 + value
    })
    expect(result).toBe(321)
    expect(seen).toEqual([2, 1])
  })
  it('should hand the reducer (accumulator, value, value, set, ctx)', async () => {
    const input = new Set([1, 2, 3])
    const calls: unknown[][] = []
    const result = await reduceRightSetAsync(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 3, 3, input, { stop: expect.any(Function) }],
      [3, 2, 2, input, { stop: expect.any(Function) }],
      [5, 1, 1, input, { stop: expect.any(Function) }],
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
        expectTypeOf(reduceRightSetAsync(set, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceRightSetAsync(set, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceRightSetAsync(set, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceRightSetAsync(set, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightSetAsync(readonlySet, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceRightSetAsync(ids, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightSetAsync(set, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return accumulator
        })
        reduceRightSetAsync(
          set,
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
          reduceRightSetAsync(set, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceRightSetAsync(
            set,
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
        // @ts-expect-error an array is no Set
        reduceRightSetAsync([1], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightSetAsync(set, toText)
        // @ts-expect-error it takes no options
        reduceRightSetAsync(set, toText, '', { concurrency: 2 })
      })
    })
  })
})
