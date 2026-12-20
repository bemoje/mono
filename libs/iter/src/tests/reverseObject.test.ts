import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseObject } from '../reverseObject'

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

describe(reverseObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(Object.keys(reverseObject({ a: 1, b: 2 })), ['b', 'a'], 'reversed')
    }).not.toThrow()
  })
  it('should give an object in the opposite order', () => {
    const input = { a: 1, b: 2, c: 3 }
    const result = reverseObject(input)
    expect(Object.entries(result)).toEqual([
      ['c', 3],
      ['b', 2],
      ['a', 1],
    ])
    expect(result).not.toBe(input)
    expect(Object.keys(input)).toEqual(['a', 'b', 'c'])
    const one = { a: 1 }
    expect(reverseObject(one)).not.toBe(one)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = reverseObject(withProto)
    expect(Object.keys(result)).toEqual(['a', '__proto__', 'b'])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should put keys that look like whole numbers first', () => {
    expect(Object.keys(reverseObject({ a: 1, b: 2, 2: 'x', 1: 'y' }))).toEqual(['1', '2', 'b', 'a'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseObject(user)).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseObject(literal)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(reverseObject({ a: 1 })).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        reverseObject(1)
        // @ts-expect-error it takes no callback
        reverseObject(user, String)
      })
    })
  })
})
