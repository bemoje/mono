import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findObject } from '../findObject'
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

describe(findObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findObject({ a: 1, b: 2 }, (value) => {
          return value > 0
        }),
        1,
        'the first'
      )
      assert.strictEqual(
        findObject({ a: 1, b: 2 }, (value) => {
          return value > 2
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should hand the callback the object', () => {
    const input = { a: 1, b: 2 }
    const calls: unknown[][] = []
    const result = findObject(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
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
          findObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<string | number | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findObject(user, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findObject(literal, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(findObject({ a: 1 }, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findObject(user, (value, key, object) => {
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
        findObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        findObject(user, givePromise)
        // @ts-expect-error it takes no options
        findObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
