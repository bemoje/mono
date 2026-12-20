import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInIterableAsync } from '../everyInIterableAsync'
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

describe(everyInIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await everyInIterableAsync(new Set([1, 2]), async (value) => {
            return value > 0
          }),
          true,
          'all above 0'
        )
        assert.strictEqual(
          await everyInIterableAsync(new Set([1, 2]), async (value) => {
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
    const result = await everyInIterableAsync(input, async (...args) => {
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
    await expect(everyInIterableAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyInIterableAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyInIterableAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInIterableAsync([1, 2] as const, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInIterableAsync(set, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInIterableAsync(generator, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInIterableAsync('ab', keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInIterableAsync(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyInIterableAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInIterableAsync(mixed, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        everyInIterableAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        everyInIterableAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyInIterableAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        everyInIterableAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyInIterableAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
