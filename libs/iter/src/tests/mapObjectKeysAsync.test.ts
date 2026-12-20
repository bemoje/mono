import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObjectKeysAsync } from '../mapObjectKeysAsync'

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
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never
declare const keep: () => boolean

describe(mapObjectKeysAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapObjectKeysAsync({ a: 1, b: 2, c: 3 }, async (key) => {
            return key.toUpperCase()
          }),
          {
            A: 1,
            B: 2,
            C: 3,
          }
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an object of the mapped keys', async () => {
    const result = await mapObjectKeysAsync({ a: 1, b: 2, c: 3 }, async (key) => {
      return key.toUpperCase()
    })
    expect(result).toEqual({ A: 1, B: 2, C: 3 })
  })
  it('should hand the callback the object', async () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    await mapObjectKeysAsync(container, async (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })
  it('should keep an own __proto__ key as an own key', async () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = await mapObjectKeysAsync(source, async (key) => {
      return key
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    const renamed = await mapObjectKeysAsync({ a: 1 }, async () => {
      return '__proto__'
    })
    expect(Object.getPrototypeOf(renamed)).toBe(Object.prototype)
    expect(Object.keys(renamed)).toEqual(['__proto__'])
  })
  it('should let a later property win over an earlier one of the same new key', async () => {
    const result = await mapObjectKeysAsync({ a: 1, b: 2 }, async () => {
      return 'x'
    })
    expect(result).toEqual({ x: 2 })
  })

  it('should hand the options on', async () => {
    await expect(mapObjectKeysAsync({ a: 1 }, String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObjectKeysAsync(user, (key) => {
            return key.toUpperCase()
          })
        ).toEqualTypeOf<Promise<Record<string, string | number>>>()
        expectTypeOf(
          mapObjectKeysAsync(user, async (key) => {
            return key.toUpperCase()
          })
        ).toEqualTypeOf<Promise<Record<string, string | number>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectKeysAsync(literal, String)).toEqualTypeOf<Promise<Record<string, number | string>>>()
        expectTypeOf(
          mapObjectKeysAsync(user, (): 'id' => {
            return 'id'
          })
        ).toEqualTypeOf<Promise<Record<'id', string | number>>>()
        expectTypeOf(
          mapObjectKeysAsync(user, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<Record<number, string | number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObjectKeysAsync(user, (key, value, object) => {
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return key
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectKeysAsync(user, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<Record<string, string | number>>
        >()
        expectTypeOf(mapObjectKeysAsync(user, String, {})).toEqualTypeOf<
          Promise<Record<string, string | number>>
        >()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObjectKeysAsync(1, String)
        // @ts-expect-error a key is a string, number or symbol
        mapObjectKeysAsync(user, () => {
          return {}
        })
        // @ts-expect-error a mapper gets no stop context
        mapObjectKeysAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        mapObjectKeysAsync(user, String, { concurrency: '2' })
      })
    })
  })
})
