import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someIterableAsync } from '../someIterableAsync'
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

describe(someIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await someIterableAsync(new Set([1, 2]), async (value) => {
            return value > 1
          }),
          true,
          'one above 1'
        )
        assert.strictEqual(
          await someIterableAsync(new Set([1, 2]), async (value) => {
            return value > 2
          }),
          false,
          'none above 2'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand the callback (value, index)', async () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    const result = await someIterableAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should hand the options on', async () => {
    await expect(someIterableAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someIterableAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someIterableAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someIterableAsync([1, 2] as const, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someIterableAsync(set, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someIterableAsync(generator, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someIterableAsync('ab', keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someIterableAsync(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(someIterableAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someIterableAsync(mixed, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        someIterableAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        someIterableAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someIterableAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        someIterableAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        someIterableAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
