import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyIterableAsync } from '../everyIterableAsync'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, ctx: { stop: () => void }) => never

describe(everyIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await everyIterableAsync(new Set([1, 2]), async (value) => {
            return value > 0
          }),
          true,
          'all above 0'
        )
        assert.strictEqual(
          await everyIterableAsync(new Set([1, 2]), async (value) => {
            return value > 1
          }),
          false,
          'not all above 1'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand the callback (value, index)', async () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    const result = await everyIterableAsync(input, async (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should hand the options on', async () => {
    await expect(everyIterableAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyIterableAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyIterableAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyIterableAsync([1, 2] as const, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyIterableAsync(set, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyIterableAsync(generator, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyIterableAsync('ab', keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyIterableAsync(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyIterableAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyIterableAsync(mixed, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        everyIterableAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        everyIterableAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyIterableAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        everyIterableAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyIterableAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
