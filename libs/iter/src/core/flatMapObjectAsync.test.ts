import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapObjectAsync } from './flatMapObjectAsync'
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
declare const literal: { a: number; b: number }
declare const toPairs: (value: unknown, key: string) => [string, boolean][]
declare const giveNumbers: () => number[]
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(flatMapObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await flatMapObjectAsync({ a: 1, b: 2 }, async (value, key) => {
            return [[key.toUpperCase(), value * 2]]
          }),
          { A: 2, B: 4 },
          'key and value together'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an object of the pairs the mapper gives, a later key over an earlier one', async () => {
    const result = await flatMapObjectAsync({ a: 1, b: 2 }, async (value, key) => {
      return [
        ['x', value],
        [`${key}!`, value],
      ]
    })
    expect(Object.entries(result)).toEqual([
      ['x', 2],
      ['a!', 1],
      ['b!', 2],
    ])
  })
  it('should hand the callback the object', async () => {
    const object = { a: 1 }
    const calls: unknown[][] = []
    await flatMapObjectAsync(object, (...args) => {
      calls.push(args)
      return []
    })
    expect(calls).toEqual([[1, 'a', object]])
    expect(calls[0][2]).toBe(object)
  })
  it('should keep an own __proto__ key as an own key', async () => {
    const object = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = await flatMapObjectAsync(object, (value, key) => {
      return [[key, value]]
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should hand the options on', async () => {
    await expect(
      flatMapObjectAsync(
        { a: 1 },
        () => {
          return []
        },
        { concurrency: 0 }
      )
    ).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapObjectAsync(literal, (value, key) => {
            return [[key, String(value)]] as const
          })
        ).toEqualTypeOf<Promise<{ a: string; b: string }>>()
        expectTypeOf(
          flatMapObjectAsync(literal, async (value, key) => {
            return [[key.toUpperCase(), value]] as const
          })
        ).toEqualTypeOf<Promise<{ [key: string]: number }>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapObjectAsync(user, toPairs)).toEqualTypeOf<Promise<{ [key: string]: boolean }>>()
        expectTypeOf(flatMapObjectAsync({ a: 1 }, toPairs)).toEqualTypeOf<Promise<{ [key: string]: boolean }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapObjectAsync(user, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
          return []
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(flatMapObjectAsync(user, toPairs, { concurrency: 2 })).toEqualTypeOf<
          Promise<{ [key: string]: boolean }>
        >()
        expectTypeOf(flatMapObjectAsync(user, toPairs, {})).toEqualTypeOf<Promise<{ [key: string]: boolean }>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a string is no object
        flatMapObjectAsync('ab', toPairs)
        // @ts-expect-error the mapper gives pairs
        flatMapObjectAsync(user, giveNumbers)
        // @ts-expect-error a mapper gets no stop context
        flatMapObjectAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        flatMapObjectAsync(user, toPairs, { concurrency: '2' })
      })
    })
  })
})
