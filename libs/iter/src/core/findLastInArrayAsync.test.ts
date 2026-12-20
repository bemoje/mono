import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastInArrayAsync } from './findLastInArrayAsync'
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

describe(findLastInArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastInArrayAsync([1, 2], async (value) => {
            return value > 0
          }),
          2,
          'the last'
        )
        assert.strictEqual(
          await findLastInArrayAsync([1, 2], async (value) => {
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
      await findLastInArrayAsync([1, 5, 8, 2], (value) => {
        return value > 4
      })
    ).toBe(8)
    expect(
      await findLastInArrayAsync([1, 5, 8, 2], async (value) => {
        return value > 4
      })
    ).toBe(8)
  })

  it('should give a value that is falsy', async () => {
    expect(
      await findLastInArrayAsync([1, 0, 2], async (value) => {
        return value === 0
      })
    ).toBe(0)
  })

  it('should give undefined when it holds for none', async () => {
    expect(
      await findLastInArrayAsync([1, 5, 8], (value) => {
        return value > 8
      })
    ).toBeUndefined()
    expect(
      await findLastInArrayAsync([], () => {
        return true
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, index, array), the index that of the input', async () => {
    const input = [10, 20, 30]
    const calls: unknown[][] = []
    const result = await findLastInArrayAsync(input, async (...args) => {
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

  it('should skip a hole, which the native findLast visits', async () => {
    const sparse: number[] = []
    sparse[0] = 1
    sparse[1] = 2
    sparse.length = 3
    const called: number[] = []
    const found = await findLastInArrayAsync(sparse, (_value, index) => {
      called.push(index)
      return true
    })
    expect(found).toBe(2)
    expect(called).toEqual([1, 0])
  })

  it('should start the callbacks from the last index down', async () => {
    const started: number[] = []
    const predicate = (value: number, index: number) => {
      started.push(index)
      return value <= 2
    }
    expect(await findLastInArrayAsync([1, 2, 3, 4], predicate, { concurrency: 1 })).toBe(2)
    expect(started).toEqual([3, 2, 1])

    started.length = 0
    await findLastInArrayAsync([1, 2, 3, 4], (value, index) => {
      started.push(index)
      return false
    })
    expect(started).toEqual([3, 2, 1, 0])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findLastInArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInArrayAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastInArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastInArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<
          Promise<1 | 2 | 3 | undefined>
        >()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastInArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastInArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findLastInArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findLastInArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findLastInArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastInArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findLastInArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastInArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
