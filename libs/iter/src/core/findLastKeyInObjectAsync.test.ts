import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastKeyInObjectAsync } from './findLastKeyInObjectAsync'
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

describe(findLastKeyInObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastKeyInObjectAsync({ a: 2, b: 1, c: 2 }, async (value) => {
            return value === 2
          }),
          'c',
          'the last'
        )
        assert.strictEqual(
          await findLastKeyInObjectAsync({ a: 1 }, async (value) => {
            return value > 1
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the last own string key whose value the predicate holds for', async () => {
    const isTwo = (value: number) => {
      return value === 2
    }
    expect(await findLastKeyInObjectAsync({ a: 2, b: 2, c: 1 }, isTwo)).toBe('b')
    expect(
      await findLastKeyInObjectAsync({ a: 2, b: 2, c: 1 }, async (value) => {
        return isTwo(value)
      })
    ).toBe('b')
    expect(await findLastKeyInObjectAsync({}, isTwo)).toBeUndefined()
    expect(
      await findLastKeyInObjectAsync(Object.create({ inherited: 2 }) as { inherited: number }, isTwo)
    ).toBeUndefined()
    expect(await findLastKeyInObjectAsync({ [Symbol('s')]: 2, a: 1 } as { a: number }, isTwo)).toBeUndefined()
  })

  it('should find an own __proto__ key', async () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(
      await findLastKeyInObjectAsync(withProto, (value) => {
        return value === 0
      })
    ).toBe('__proto__')
  })

  it('should hand the callback (value, key, object) and start from the last key down, and none further once it is found', async () => {
    const input = { a: 1, b: 2, c: 3 }
    const calls: unknown[][] = []
    const result = await findLastKeyInObjectAsync(
      input,
      async (...args) => {
        calls.push(args)
        return args[0] === 2
      },
      { concurrency: 1 }
    )
    expect(result).toBe('b')
    expect(calls).toEqual([
      [3, 'c', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(findLastKeyInObjectAsync({ a: 1 }, Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyInObjectAsync(user, keep)).toEqualTypeOf<Promise<'name' | 'age' | undefined>>()
        expectTypeOf(
          findLastKeyInObjectAsync(literal, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<'a' | 'b' | undefined>>()
        expectTypeOf(findLastKeyInObjectAsync({ a: 1 }, keep)).toEqualTypeOf<Promise<'a' | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastKeyInObjectAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyInObjectAsync(user, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<'name' | 'age' | undefined>
        >()
        expectTypeOf(findLastKeyInObjectAsync(user, keep, {})).toEqualTypeOf<Promise<'name' | 'age' | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        findLastKeyInObjectAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findLastKeyInObjectAsync(user, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastKeyInObjectAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        findLastKeyInObjectAsync(user, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastKeyInObjectAsync(user, keep, { limit: 2 })
      })
    })
  })
})
