import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInArrayAsync } from '../everyInArrayAsync'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const readonlyArray: readonly number[]
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(everyInArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await everyInArrayAsync([1, 2], async (value) => {
            return value > 0
          }),
          true,
          'all above 0'
        )
        assert.strictEqual(
          await everyInArrayAsync([1, 2], async (value) => {
            return value > 1
          }),
          false,
          'not all above 1'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give whether the predicate holds for every value', async () => {
    expect(
      await everyInArrayAsync([1, 2, 3], (value) => {
        return value > 0
      })
    ).toBe(true)
    expect(
      await everyInArrayAsync([1, 2, 3], (value) => {
        return value > 1
      })
    ).toBe(false)
    expect(
      await everyInArrayAsync([1, 2, 3], async (value) => {
        return value > 0
      })
    ).toBe(true)
    expect(
      await everyInArrayAsync([1, 2, 3], async (value) => {
        return value > 1
      })
    ).toBe(false)
  })

  it('should hand the callback (value, index, array)', async () => {
    const input = [10, 20, 30]
    const calls: unknown[][] = []
    const result = await everyInArrayAsync(input, async (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
    expect(calls).toEqual([
      [10, 0, input],
      [20, 1, input],
      [30, 2, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should give true for an empty input', async () => {
    expect(
      await everyInArrayAsync([], () => {
        return false
      })
    ).toBe(true)
  })

  it('should hand the options on', async () => {
    await expect(everyInArrayAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyInArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyInArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyInArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        everyInArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        everyInArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyInArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        everyInArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyInArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
