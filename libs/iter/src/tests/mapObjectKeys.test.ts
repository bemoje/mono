import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapObjectKeys } from '../mapObjectKeys'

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

describe(mapObjectKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapObjectKeys({ a: 1, b: 2, c: 3 }, (key) => {
          return key.toUpperCase()
        }),
        { A: 1, B: 2, C: 3 }
      )
    }).not.toThrow()
  })
  it('should give an object of the mapped keys', () => {
    const result = mapObjectKeys({ a: 1, b: 2, c: 3 }, (key) => {
      return key.toUpperCase()
    })
    expect(result).toEqual({ A: 1, B: 2, C: 3 })
  })
  it('should hand the callback the object', () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    mapObjectKeys(container, (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = mapObjectKeys(source, (key) => {
      return key
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    const renamed = mapObjectKeys({ a: 1 }, () => {
      return '__proto__'
    })
    expect(Object.getPrototypeOf(renamed)).toBe(Object.prototype)
    expect(Object.keys(renamed)).toEqual(['__proto__'])
  })
  it('should let a later property win over an earlier one of the same new key', () => {
    const result = mapObjectKeys({ a: 1, b: 2 }, () => {
      return 'x'
    })
    expect(result).toEqual({ x: 2 })
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapObjectKeys(user, (key) => {
            return key.toUpperCase()
          })
        ).toEqualTypeOf<Record<string, string | number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapObjectKeys(literal, String)).toEqualTypeOf<Record<string, number | string>>()
        expectTypeOf(
          mapObjectKeys(user, (): 'id' => {
            return 'id'
          })
        ).toEqualTypeOf<Record<'id', string | number>>()
        expectTypeOf(
          mapObjectKeys(user, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Record<number, string | number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapObjectKeys(user, (key, value, object) => {
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return key
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        mapObjectKeys(1, String)
        // @ts-expect-error a key is a string, number or symbol
        mapObjectKeys(user, () => {
          return {}
        })

        // @ts-expect-error it takes no options
        mapObjectKeys(user, String, { concurrency: 2 })
      })
    })
  })
})
