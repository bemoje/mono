import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterObject } from './filterObject'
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
declare const optional: { a?: number; b: string; c: number | undefined }
declare const keep: () => boolean

describe(filterObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filterObject({ a: 1, b: 2, c: 3 }, (value) => {
          return value > 1
        }),
        { b: 2, c: 3 }
      )
    }).not.toThrow()
  })
  it('should give an object of the kept properties', () => {
    const result = filterObject({ a: 1, b: 2, c: 3 }, (value) => {
      return value > 1
    })
    expect(result).toEqual({ b: 2, c: 3 })
  })
  it('should hand the callback the object', () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    filterObject(container, (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = filterObject(source, () => {
      return true
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Partial<User>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObject(user, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<{ name?: string }>()
        expectTypeOf(
          filterObject({ a: 1, b: 2 } as const, (value): value is 1 => {
            return value === 1
          })
        ).toEqualTypeOf<{ a?: 1 }>()
        expectTypeOf(
          filterObject(optional, (value) => {
            return value !== undefined
          })
        ).toEqualTypeOf<{ a?: number; b?: string; c?: number }>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterObject(literal, keep)).toEqualTypeOf<Partial<{ a: number; b: string }>>()
        expectTypeOf(filterObject({ a: 1 }, keep)).toEqualTypeOf<Partial<{ a: number }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterObject(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        filterObject(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterObject(user, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterObject(user, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
