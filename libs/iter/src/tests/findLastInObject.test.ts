import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastInObject } from '../findLastInObject'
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

describe(findLastInObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastInObject({ a: 1, b: 2 }, (value) => {
          return value > 0
        }),
        2,
        'the last'
      )
      assert.strictEqual(
        findLastInObject({ a: 1, b: 2 }, (value) => {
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
    const result = findLastInObject(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [2, 'b', input],
      [1, 'a', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInObject(user, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<string | number | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInObject(user, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastInObject(literal, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(findLastInObject({ a: 1 }, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastInObject(user, (value, key, object) => {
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
        findLastInObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findLastInObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastInObject(user, givePromise)
        // @ts-expect-error it takes no options
        findLastInObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
