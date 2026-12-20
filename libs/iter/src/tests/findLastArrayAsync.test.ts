import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastArrayAsync } from '../findLastArrayAsync'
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

describe(findLastArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastArrayAsync([1, 2], async (value) => {
            return value > 0
          }),
          2,
          'the last'
        )
        assert.strictEqual(
          await findLastArrayAsync([1, 2], async (value) => {
            return value > 2
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the last value the predicate holds for', async () => {
    expect(
      await findLastArrayAsync([1, 5, 8, 2], (value) => {
        return value > 4
      })
    ).toBe(8)
    expect(
      await findLastArrayAsync([1, 5, 8, 2], async (value) => {
        return value > 4
      })
    ).toBe(8)
  })

  it('should give a value that is falsy', async () => {
    expect(
      await findLastArrayAsync([1, 0, 2], async (value) => {
        return value === 0
      })
    ).toBe(0)
  })

  it('should give undefined when it holds for none', async () => {
    expect(
      await findLastArrayAsync([1, 5, 8], (value) => {
        return value > 8
      })
    ).toBeUndefined()
    expect(
      await findLastArrayAsync([], () => {
        return true
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, index, array), the index that of the input', async () => {
    const input = [10, 20, 30]
    const calls: unknown[][] = []
    const result = await findLastArrayAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [30, 2, input],
      [20, 1, input],
      [10, 0, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should start the callbacks from the last index down', async () => {
    const started: number[] = []
    const predicate = (value: number, index: number) => {
      started.push(index)
      return value <= 2
    }
    expect(await findLastArrayAsync([1, 2, 3, 4], predicate, { concurrency: 1 })).toBe(2)
    expect(started).toEqual([3, 2, 1])

    started.length = 0
    await findLastArrayAsync([1, 2, 3, 4], (value, index) => {
      started.push(index)
      return false
    })
    expect(started).toEqual([3, 2, 1, 0])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findLastArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastArrayAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<1 | 2 | 3 | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findLastArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findLastArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findLastArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findLastArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
