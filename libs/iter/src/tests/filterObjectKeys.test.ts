import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterObjectKeys } from '../filterObjectKeys'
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

describe(filterObjectKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filterObjectKeys({ a: 1, b: 2, c: 3 }, (key) => {
          return key !== 'a'
        }),
        { b: 2, c: 3 }
      )
    }).not.toThrow()
  })
  it('should give an object of the kept properties', () => {
    const result = filterObjectKeys({ a: 1, b: 2, c: 3 }, (key) => {
      return key !== 'a'
    })
    expect(result).toEqual({ b: 2, c: 3 })
  })
  it('should hand the callback the object', () => {
    const container = { a: 1 }
    const seen: unknown[][] = []
    filterObjectKeys(container, (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const source = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = filterObjectKeys(source, () => {
      return true
    })
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectKeys(user, (key, value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Partial<User>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterObjectKeys(user, (key): key is 'name' => {
            return key === 'name'
          })
        ).toEqualTypeOf<Pick<User, 'name'>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterObjectKeys(literal, keep)).toEqualTypeOf<Partial<{ a: number; b: string }>>()
        expectTypeOf(filterObjectKeys({ a: 1 }, keep)).toEqualTypeOf<Partial<{ a: number }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterObjectKeys(user, (key, value, object) => {
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        filterObjectKeys(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterObjectKeys(user, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterObjectKeys(user, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterObjectKeys(user, keep, { concurrency: 2 })
      })
    })
  })
})
