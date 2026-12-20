import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObjectAsync } from '../mapObjectAsync'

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

describe(mapObjectAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapObjectAsync({ a: 1, b: 2, c: 3 }, async (value) => {
            return value * 10
          }),
          {
            a: 10,
            b: 20,
            c: 30,
          }
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an object of the mapped values', async () => {
    const result = await mapObjectAsync({ a: 1, b: 2, c: 3 }, async (value) => {
      return value * 10
    })
    expect(result).toEqual({ a: 10, b: 20, c: 30 })
  })
  it('should hand the callback the object', async () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    await mapObjectAsync(container, async (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })
  it('should keep an own __proto__ key as an own key', async () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = await mapObjectAsync(source, async (value) => {
      return value
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
  })

  it('should hand the options on', async () => {
    await expect(mapObjectAsync({ a: 1 }, String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObjectAsync(user, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Record<'name' | 'age', string>>>()
        expectTypeOf(
          mapObjectAsync(user, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Record<'name' | 'age', string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectAsync(literal, String)).toEqualTypeOf<Promise<Record<'a' | 'b', string>>>()
        expectTypeOf(mapObjectAsync({ a: 1 }, String)).toEqualTypeOf<Promise<Record<'a', string>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObjectAsync(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectAsync(user, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<Record<'name' | 'age', string>>
        >()
        expectTypeOf(mapObjectAsync(user, String, {})).toEqualTypeOf<Promise<Record<'name' | 'age', string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObjectAsync(1, String)
        // @ts-expect-error a mapper gets no stop context
        mapObjectAsync(user, withStop)
        // @ts-expect-error concurrency is a number
        mapObjectAsync(user, String, { concurrency: '2' })
      })
    })
  })
})
