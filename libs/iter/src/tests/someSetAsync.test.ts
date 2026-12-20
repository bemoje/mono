import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someSetAsync } from '../someSetAsync'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(someSetAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await someSetAsync(new Set([1, 2]), async (value) => {
            return value > 1
          }),
          true,
          'one above 1'
        )
        assert.strictEqual(
          await someSetAsync(new Set([1, 2]), async (value) => {
            return value > 2
          }),
          false,
          'none above 2'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand the callback (value, value, set)', async () => {
    const input = new Set([1, 2])
    const calls: unknown[][] = []
    const result = await someSetAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
    expect(calls).toEqual([
      [1, 1, input],
      [2, 2, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(someSetAsync(new Set([1]), Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someSetAsync(set, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someSetAsync(set, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someSetAsync(readonlySet, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someSetAsync(ids, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someSetAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(someSetAsync(set, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someSetAsync(set, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        someSetAsync([1], keep)
        // @ts-expect-error the predicate gives a boolean
        someSetAsync(set, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someSetAsync(set, withStop)
        // @ts-expect-error concurrency is a number
        someSetAsync(set, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        someSetAsync(set, keep, { limit: 2 })
      })
    })
  })
})
