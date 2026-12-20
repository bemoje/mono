import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someInArrayAsync } from '../someInArrayAsync'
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

describe(someInArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await someInArrayAsync([1, 2], async (value) => {
            return value > 1
          }),
          true,
          'one above 1'
        )
        assert.strictEqual(
          await someInArrayAsync([1, 2], async (value) => {
            return value > 2
          }),
          false,
          'none above 2'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give whether the predicate holds for any value', async () => {
    expect(
      await someInArrayAsync([1, 2, 3], (value) => {
        return value > 2
      })
    ).toBe(true)
    expect(
      await someInArrayAsync([1, 2, 3], (value) => {
        return value > 3
      })
    ).toBe(false)
    expect(
      await someInArrayAsync([1, 2, 3], async (value) => {
        return value > 2
      })
    ).toBe(true)
    expect(
      await someInArrayAsync([1, 2, 3], async (value) => {
        return value > 3
      })
    ).toBe(false)
  })

  it('should hand the callback (value, index, array)', async () => {
    const input = [10, 20]
    const calls: unknown[][] = []
    await someInArrayAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(calls).toEqual([
      [10, 0, input],
      [20, 1, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should give false for an empty input', async () => {
    expect(
      await someInArrayAsync([], () => {
        return true
      })
    ).toBe(false)
  })

  it('should hand the options on', async () => {
    await expect(someInArrayAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someInArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someInArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someInArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someInArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someInArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(someInArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someInArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        someInArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        someInArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someInArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        someInArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        someInArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
