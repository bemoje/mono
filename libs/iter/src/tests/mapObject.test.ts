import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObject } from '../mapObject'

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

describe(mapObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapObject({ a: 1, b: 2, c: 3 }, (value) => {
          return value * 10
        }),
        { a: 10, b: 20, c: 30 }
      )
    }).not.toThrow()
  })
  it('should give an object of the mapped values', () => {
    const result = mapObject({ a: 1, b: 2, c: 3 }, (value) => {
      return value * 10
    })
    expect(result).toEqual({ a: 10, b: 20, c: 30 })
  })
  it('should hand the callback the object', () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    mapObject(container, (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = mapObject(source, (value) => {
      return value
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObject(user, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Record<'name' | 'age', string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObject(literal, String)).toEqualTypeOf<Record<'a' | 'b', string>>()
        expectTypeOf(mapObject({ a: 1 }, String)).toEqualTypeOf<Record<'a', string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObject(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObject(1, String)

        // @ts-expect-error it takes no options
        mapObject(user, String, { concurrency: 2 })
      })
    })
  })
})
