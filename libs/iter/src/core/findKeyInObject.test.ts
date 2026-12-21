import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findKeyInObject } from './findKeyInObject'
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

describe(findKeyInObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findKeyInObject({ a: 1, b: 2, c: 2 }, (value) => {
          return value === 2
        }),
        'b',
        'the first'
      )
      assert.strictEqual(
        findKeyInObject({ a: 1 }, (value) => {
          return value > 1
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should give the first own string key whose value the predicate holds for', () => {
    const isTwo = (value: number) => {
      return value === 2
    }
    expect(findKeyInObject({ a: 1, b: 2, c: 2 }, isTwo)).toBe('b')
    expect(findKeyInObject({}, isTwo)).toBeUndefined()
    expect(findKeyInObject(Object.create({ inherited: 2 }) as { inherited: number }, isTwo)).toBeUndefined()
    expect(findKeyInObject({ [Symbol('s')]: 2, a: 1 } as { a: number }, isTwo)).toBeUndefined()
  })

  it('should find an own __proto__ key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(
      findKeyInObject(withProto, (value) => {
        return value === 0
      })
    ).toBe('__proto__')
  })

  it('should hand the callback (value, key, object) and read no further once it is found', () => {
    const input = { a: 1, b: 2, c: 3 }
    const calls: unknown[][] = []
    const result = findKeyInObject(input, (...args) => {
      calls.push(args)
      return args[0] === 2
    })
    expect(result).toBe('b')
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findKeyInObject(user, keep)).toEqualTypeOf<'name' | 'age' | undefined>()
        expectTypeOf(findKeyInObject(literal, keep)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(findKeyInObject({ a: 1 }, keep)).toEqualTypeOf<'a' | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findKeyInObject(user, (value, key, object) => {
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
        findKeyInObject(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findKeyInObject(user, giveText)
        // @ts-expect-error a sync form takes no promise
        findKeyInObject(user, givePromise)
        // @ts-expect-error it takes no options
        findKeyInObject(user, keep, { concurrency: 2 })
      })
    })
  })
})
