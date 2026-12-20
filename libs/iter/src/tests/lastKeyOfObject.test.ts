import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { lastKeyOfObject } from '../lastKeyOfObject'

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

describe(lastKeyOfObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(lastKeyOfObject({ a: 1, b: 2, c: 2 }, 2), 'c', 'the last key')
    }).not.toThrow()
  })
  it('should give the last own string key of the value', () => {
    expect(lastKeyOfObject({ a: 1, b: 2, c: 2 }, 2)).toBe('c')
    expect(lastKeyOfObject({ a: 1 }, 2)).toBeUndefined()
  })
  it('should find an own __proto__ key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(lastKeyOfObject(withProto, 0)).toBe('__proto__')
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfObject(user, 'ann')).toEqualTypeOf<'name' | 'age' | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfObject(literal, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(lastKeyOfObject({ a: 1 }, 1)).toEqualTypeOf<'a' | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        lastKeyOfObject(1, 1)
        // @ts-expect-error the value is of the type of the values
        lastKeyOfObject(user, true)
      })
    })
  })
})
