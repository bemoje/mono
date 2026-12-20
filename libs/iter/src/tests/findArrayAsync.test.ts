import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findArrayAsync } from '../findArrayAsync'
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

describe(findArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findArrayAsync([1, 2], async (value) => {
            return value > 0
          }),
          1,
          'the first'
        )
        assert.strictEqual(
          await findArrayAsync([1, 2], async (value) => {
            return value > 2
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the first value the predicate holds for', async () => {
    expect(
      await findArrayAsync([1, 5, 8], (value) => {
        return value > 4
      })
    ).toBe(5)
    expect(
      await findArrayAsync([1, 5, 8], async (value) => {
        return value > 4
      })
    ).toBe(5)
  })

  it('should hand the callback (value, index, array)', async () => {
    const input = [10, 20]
    const calls: unknown[][] = []
    await findArrayAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(calls).toEqual([
      [10, 0, input],
      [20, 1, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should give a value that is falsy', async () => {
    expect(
      await findArrayAsync([1, 0, 2], async (value) => {
        return value === 0
      })
    ).toBe(0)
  })

  it('should give undefined when it holds for none', async () => {
    expect(
      await findArrayAsync([1, 5, 8], (value) => {
        return value > 8
      })
    ).toBeUndefined()
    expect(
      await findArrayAsync([], () => {
        return true
      })
    ).toBeUndefined()
  })

  it('should hand the options on', async () => {
    await expect(findArrayAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findArrayAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<1 | 2 | 3 | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
