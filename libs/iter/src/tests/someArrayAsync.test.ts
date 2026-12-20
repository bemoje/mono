import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someArrayAsync } from '../someArrayAsync'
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

describe(someArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await someArrayAsync([1, 2], async (value) => {
            return value > 1
          }),
          true,
          'one above 1'
        )
        assert.strictEqual(
          await someArrayAsync([1, 2], async (value) => {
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
      await someArrayAsync([1, 2, 3], (value) => {
        return value > 2
      })
    ).toBe(true)
    expect(
      await someArrayAsync([1, 2, 3], (value) => {
        return value > 3
      })
    ).toBe(false)
    expect(
      await someArrayAsync([1, 2, 3], async (value) => {
        return value > 2
      })
    ).toBe(true)
    expect(
      await someArrayAsync([1, 2, 3], async (value) => {
        return value > 3
      })
    ).toBe(false)
  })

  it('should give false for an empty input', async () => {
    expect(
      await someArrayAsync([], () => {
        return true
      })
    ).toBe(false)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(someArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        someArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        someArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        someArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        someArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
