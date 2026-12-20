import assert from 'node:assert'
import { expect } from 'vitest'
import { concatObjects } from '../concatObjects'
import { describe } from 'vitest'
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
declare const users: User[]

describe(concatObjects.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        concatObjects({ a: 1, b: 2 }, { b: 3, c: 4 }),
        { a: 1, b: 3, c: 4 },
        'a later key over an earlier one'
      )
    }).not.toThrow()
  })
  it('should give a new object of the properties of each, a later key over an earlier one in its place', () => {
    const result = concatObjects({ a: 1, b: 2 }, { b: 3, c: 4 }, { a: 5 })
    expect(Object.entries(result)).toEqual([
      ['a', 5],
      ['b', 3],
      ['c', 4],
    ])
    expect(concatObjects({ a: 1 })).toEqual({ a: 1 })
  })
  it('should leave the inputs unchanged', () => {
    const first = { a: 1 }
    const second = { a: 2, b: 3 }
    const result = concatObjects(first, second)
    expect(result).not.toBe(first)
    expect(first).toEqual({ a: 1 })
    expect(second).toEqual({ a: 2, b: 3 })
    const only = { a: 1 }
    expect(concatObjects(only)).not.toBe(only)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const first = JSON.parse('{"__proto__":1}') as Record<string, number>
    const second = JSON.parse('{"__proto__":2,"a":3}') as Record<string, number>
    const result = concatObjects(first, second)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toBe(2)
  })
  it('should put keys that look like whole numbers first', () => {
    expect(Object.keys(concatObjects({ b: 1, 2: 'x' }, { a: 2, 1: 'y' }))).toEqual(['1', '2', 'b', 'a'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatObjects(user, { email: 'ann@example.com' })).toEqualTypeOf<{
          name: string
          age: number
          email: string
        }>()
        expectTypeOf(concatObjects(user, { email: 'ann@example.com' }, { admin: true })).toEqualTypeOf<{
          name: string
          age: number
          email: string
          admin: boolean
        }>()
        expectTypeOf(concatObjects(user, user, user, user)).toEqualTypeOf<User>()
        expectTypeOf(concatObjects(user)).toEqualTypeOf<User>()
        expectTypeOf(concatObjects(...users)).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatObjects({ a: 1 }, { b: 'x' })).toEqualTypeOf<{ a: number; b: string }>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        concatObjects(user, 1)
        // @ts-expect-error a string is no object
        concatObjects('a', user)
      })
    })
  })
})
