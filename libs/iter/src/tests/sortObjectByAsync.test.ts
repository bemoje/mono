import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObjectByAsync } from '../sortObjectByAsync'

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
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => number

describe(sortObjectByAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          Object.entries(
            await sortObjectByAsync({ a: 'ccc', b: 'a' }, async (word) => {
              return word.length
            })
          ),
          [
            ['b', 'a'],
            ['a', 'ccc'],
          ],
          'by an awaited rank'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an object ordered by what the selector gives, awaited', async () => {
    const input = { a: 2, b: 3, c: 1 }
    const result = await sortObjectByAsync(input, async (value) => {
      return -value
    })
    expect(Object.entries(result)).toEqual([
      ['b', 3],
      ['a', 2],
      ['c', 1],
    ])
    expect(result).not.toBe(input)
    expect(Object.keys(input)).toEqual(['a', 'b', 'c'])
  })
  it('should hand the callback the object', async () => {
    const object = { a: 1 }
    const calls: unknown[][] = []
    await sortObjectByAsync(object, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([[1, 'a', object]])
    expect(calls[0][2]).toBe(object)
  })
  it('should keep an own __proto__ key as an own key', async () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = await sortObjectByAsync(withProto, async (value) => {
      return value
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should put keys that look like whole numbers first', async () => {
    const result = await sortObjectByAsync({ b: 1, 2: 9, 1: 5, a: 0 }, async (value) => {
      return value
    })
    expect(Object.keys(result)).toEqual(['1', '2', 'a', 'b'])
  })
  it('should hand the options on', async () => {
    await expect(
      sortObjectByAsync(
        { a: 1 },
        (value) => {
          return value
        },
        { concurrency: 0 }
      )
    ).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByAsync(user, String)).toEqualTypeOf<Promise<User>>()
        expectTypeOf(
          sortObjectByAsync(user, async (value, key) => {
            return key
          })
        ).toEqualTypeOf<Promise<User>>()
        expectTypeOf(
          sortObjectByAsync(user, async (value) => {
            return BigInt(String(value).length)
          })
        ).toEqualTypeOf<Promise<User>>()
        expectTypeOf(
          sortObjectByAsync(user, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<User>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByAsync(literal, toNumber)).toEqualTypeOf<Promise<{ a: number; b: string }>>()
        expectTypeOf(sortObjectByAsync({ a: 1 }, toNumber)).toEqualTypeOf<Promise<{ a: number }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObjectByAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectByAsync(user, toNumber, { concurrency: 2 })).toEqualTypeOf<Promise<User>>()
        expectTypeOf(sortObjectByAsync(user, toNumber, {})).toEqualTypeOf<Promise<User>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObjectByAsync(1, toNumber)
        // @ts-expect-error a boolean is no rank
        sortObjectByAsync(user, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortObjectByAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        sortObjectByAsync(user, toNumber, { concurrency: '2' })
      })
    })
  })
})
