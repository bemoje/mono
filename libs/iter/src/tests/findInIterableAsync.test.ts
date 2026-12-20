import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findInIterableAsync } from '../findInIterableAsync'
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

describe(findInIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findInIterableAsync(new Set([1, 2]), async (value) => {
            return value > 0
          }),
          1,
          'the first'
        )
        assert.strictEqual(
          await findInIterableAsync(new Set([1, 2]), async (value) => {
            return value > 2
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand the callback (value, index)', async () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    const result = await findInIterableAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should hand the options on', async () => {
    await expect(findInIterableAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findInIterableAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findInIterableAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findInIterableAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findInIterableAsync([1, 2] as const, keep)).toEqualTypeOf<Promise<1 | 2 | undefined>>()
        expectTypeOf(findInIterableAsync(set, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findInIterableAsync(generator, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findInIterableAsync('ab', keep)).toEqualTypeOf<Promise<string | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findInIterableAsync(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findInIterableAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findInIterableAsync(mixed, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        findInIterableAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findInIterableAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findInIterableAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findInIterableAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findInIterableAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
