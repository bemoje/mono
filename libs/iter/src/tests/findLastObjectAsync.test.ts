import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastObjectAsync } from '../findLastObjectAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
}
declare const user: User
declare const literal: { a: number; b: string }
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(findLastObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastObjectAsync({ a: 1, b: 2 }, async (value) => {
            return value > 0
          }),
          2,
          'the last'
        )
        assert.strictEqual(
          await findLastObjectAsync({ a: 1, b: 2 }, async (value) => {
            return value > 2
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand the callback the object', async () => {
    const input = { a: 1, b: 2 }
    const calls: unknown[][] = []
    const result = await findLastObjectAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [2, 'b', input],
      [1, 'a', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(findLastObjectAsync({ a: 1 }, Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastObjectAsync(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<string | number | undefined>>()
        expectTypeOf(
          findLastObjectAsync(user, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<string | number | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastObjectAsync(user, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<string | number | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastObjectAsync(literal, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findLastObjectAsync({ a: 1 }, keep)).toEqualTypeOf<Promise<number | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastObjectAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastObjectAsync(user, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<string | number | undefined>
        >()
        expectTypeOf(findLastObjectAsync(user, keep, {})).toEqualTypeOf<Promise<string | number | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        findLastObjectAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findLastObjectAsync(user, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastObjectAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        findLastObjectAsync(user, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastObjectAsync(user, keep, { limit: 2 })
      })
    })
  })
})
