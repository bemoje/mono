import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someInObject } from '../someInObject'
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

describe(someInObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        someInObject({ a: 1, b: 2 }, (value) => {
          return value > 1
        }),
        true,
        'one above 1'
      )
      assert.strictEqual(
        someInObject({ a: 1, b: 2 }, (value) => {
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
    const result = someInObject(input, (...args) => {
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
          someInObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someInObject(literal, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someInObject({ a: 1 }, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someInObject(user, (value, key, object) => {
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
        someInObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        someInObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        someInObject(user, givePromise)
        // @ts-expect-error it takes no options
        someInObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
