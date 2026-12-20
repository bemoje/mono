import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keyOfObject } from '../keyOfObject'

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

describe(keyOfObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(keyOfObject({ a: 1, b: 2, c: 2 }, 2), 'b', 'the first key')
    }).not.toThrow()
  })
  it('should give the first own string key of the value', () => {
    expect(keyOfObject({ a: 1, b: 2, c: 2 }, 2)).toBe('b')
    expect(keyOfObject({ a: 1 }, 2)).toBeUndefined()
    expect(keyOfObject(Object.create({ inherited: 1 }) as { inherited?: number }, 1)).toBeUndefined()
    expect(keyOfObject({ [Symbol('s')]: 1, a: 2 } as { a: number }, 1)).toBeUndefined()
  })
  it('should find an own __proto__ key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(keyOfObject(withProto, 0)).toBe('__proto__')
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(keyOfObject(user, 'ann')).toEqualTypeOf<'name' | 'age' | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(keyOfObject(literal, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(keyOfObject({ a: 1 }, 1)).toEqualTypeOf<'a' | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        keyOfObject(1, 1)
        // @ts-expect-error the value is of the type of the values
        keyOfObject(user, true)
      })
    })
  })
})
