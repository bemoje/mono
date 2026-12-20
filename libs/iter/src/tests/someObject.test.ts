import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someObject } from '../someObject'
import { expectTypeOf } from 'vitest'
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
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(someObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        someObject({ a: 1, b: 2 }, (value) => {
          return value > 1
        }),
        true,
        'one above 1'
      )
      assert.strictEqual(
        someObject({ a: 1, b: 2 }, (value) => {
          return value > 2
        }),
        false,
        'none above 2'
      )
    }).not.toThrow()
  })

  it('should hand the callback the object', () => {
    const input = { a: 1, b: 2 }
    const calls: unknown[][] = []
    const result = someObject(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someObject(literal, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someObject({ a: 1 }, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someObject(user, (value, key, object) => {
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
        someObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        someObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        someObject(user, givePromise)
        // @ts-expect-error it takes no options
        someObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
