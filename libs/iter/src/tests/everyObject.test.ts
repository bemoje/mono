import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyObject } from '../everyObject'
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

describe(everyObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        everyObject({ a: 1, b: 2 }, (value) => {
          return value > 0
        }),
        true,
        'all above 0'
      )
      assert.strictEqual(
        everyObject({ a: 1, b: 2 }, (value) => {
          return value > 1
        }),
        false,
        'not all above 1'
      )
    }).not.toThrow()
  })

  it('should hand the callback the object', () => {
    const input = { a: 1, b: 2 }
    const calls: unknown[][] = []
    const result = everyObject(input, (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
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
          everyObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyObject(literal, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyObject({ a: 1 }, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyObject(user, (value, key, object) => {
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
        everyObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        everyObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        everyObject(user, givePromise)
        // @ts-expect-error it takes no options
        everyObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
