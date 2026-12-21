import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findKeyInObjectAsync } from './findKeyInObjectAsync'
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

describe(findKeyInObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findKeyInObjectAsync({ a: 1, b: 2, c: 2 }, async (value) => {
            return value === 2
          }),
          'b',
          'the first'
        )
        assert.strictEqual(
          await findKeyInObjectAsync({ a: 1 }, async (value) => {
            return value > 1
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the first own string key whose value the predicate holds for', async () => {
    const isTwo = (value: number) => {
      return value === 2
    }
    expect(await findKeyInObjectAsync({ a: 1, b: 2, c: 2 }, isTwo)).toBe('b')
    expect(
      await findKeyInObjectAsync({ a: 1, b: 2, c: 2 }, async (value) => {
        return isTwo(value)
      })
    ).toBe('b')
    expect(await findKeyInObjectAsync({}, isTwo)).toBeUndefined()
    expect(
      await findKeyInObjectAsync(Object.create({ inherited: 2 }) as { inherited: number }, isTwo)
    ).toBeUndefined()
    expect(await findKeyInObjectAsync({ [Symbol('s')]: 2, a: 1 } as { a: number }, isTwo)).toBeUndefined()
  })

  it('should find an own __proto__ key', async () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(
      await findKeyInObjectAsync(withProto, (value) => {
        return value === 0
      })
    ).toBe('__proto__')
  })

  it('should hand the callback (value, key, object) and start no further once it is found', async () => {
    const input = { a: 1, b: 2, c: 3 }
    const calls: unknown[][] = []
    const result = await findKeyInObjectAsync(
      input,
      async (...args) => {
        calls.push(args)
        return args[0] === 2
      },
      { concurrency: 1 }
    )
    expect(result).toBe('b')
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(findKeyInObjectAsync({ a: 1 }, Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findKeyInObjectAsync(user, keep)).toEqualTypeOf<Promise<'name' | 'age' | undefined>>()
        expectTypeOf(
          findKeyInObjectAsync(literal, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<'a' | 'b' | undefined>>()
        expectTypeOf(findKeyInObjectAsync({ a: 1 }, keep)).toEqualTypeOf<Promise<'a' | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findKeyInObjectAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findKeyInObjectAsync(user, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<'name' | 'age' | undefined>
        >()
        expectTypeOf(findKeyInObjectAsync(user, keep, {})).toEqualTypeOf<Promise<'name' | 'age' | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        findKeyInObjectAsync(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findKeyInObjectAsync(user, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findKeyInObjectAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        findKeyInObjectAsync(user, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findKeyInObjectAsync(user, keep, { limit: 2 })
      })
    })
  })
})
