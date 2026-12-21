import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastKeyInObject } from './findLastKeyInObject'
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

describe(findLastKeyInObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastKeyInObject({ a: 2, b: 1, c: 2 }, (value) => {
          return value === 2
        }),
        'c',
        'the last'
      )
      assert.strictEqual(
        findLastKeyInObject({ a: 1 }, (value) => {
          return value > 1
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should give the last own string key whose value the predicate holds for', () => {
    const isTwo = (value: number) => {
      return value === 2
    }
    expect(findLastKeyInObject({ a: 2, b: 2, c: 1 }, isTwo)).toBe('b')
    expect(findLastKeyInObject({}, isTwo)).toBeUndefined()
    expect(findLastKeyInObject(Object.create({ inherited: 2 }) as { inherited: number }, isTwo)).toBeUndefined()
    expect(findLastKeyInObject({ [Symbol('s')]: 2, a: 1 } as { a: number }, isTwo)).toBeUndefined()
  })

  it('should find an own __proto__ key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(
      findLastKeyInObject(withProto, (value) => {
        return value === 0
      })
    ).toBe('__proto__')
  })

  it('should hand the callback (value, key, object) from the last key down, and stop once it is found', () => {
    const input = { a: 1, b: 2, c: 3 }
    const calls: unknown[][] = []
    const result = findLastKeyInObject(input, (...args) => {
      calls.push(args)
      return args[0] === 2
    })
    expect(result).toBe('b')
    expect(calls).toEqual([
      [3, 'c', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyInObject(user, keep)).toEqualTypeOf<'name' | 'age' | undefined>()
        expectTypeOf(findLastKeyInObject(literal, keep)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(findLastKeyInObject({ a: 1 }, keep)).toEqualTypeOf<'a' | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastKeyInObject(user, (value, key, object) => {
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
        findLastKeyInObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findLastKeyInObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastKeyInObject(user, givePromise)
        // @ts-expect-error it takes no options
        findLastKeyInObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
