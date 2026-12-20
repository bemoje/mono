import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObject } from '../sortObject'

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
declare const compareText: (a: unknown, b: unknown) => string
declare const compareLater: (a: unknown, b: unknown) => Promise<number>

describe(sortObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        Object.entries(sortObject({ a: 3, b: 1 })),
        [
          ['b', 1],
          ['a', 3],
        ],
        'by the values'
      )
      assert.deepStrictEqual(
        Object.entries(
          sortObject({ a: 1, b: 3 }, (x, y) => {
            return y - x
          })
        ),
        [
          ['b', 3],
          ['a', 1],
        ],
        'by a comparator'
      )
    }).not.toThrow()
  })
  it('should give an object ordered by its values', () => {
    const input = { a: 2, b: 3, c: 1 }
    const result = sortObject(input, (x, y) => {
      return x - y
    })
    expect(Object.entries(result)).toEqual([
      ['c', 1],
      ['a', 2],
      ['b', 3],
    ])
    expect(result).not.toBe(input)
    expect(Object.keys(input)).toEqual(['a', 'b', 'c'])
  })
  it('should keep an own __proto__ key as an own key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = sortObject(withProto)
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should put keys that look like whole numbers first', () => {
    expect(Object.keys(sortObject({ b: 1, 2: 9, 1: 5, a: 0 }))).toEqual(['1', '2', 'a', 'b'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObject(user)).toEqualTypeOf<User>()
        expectTypeOf(
          sortObject(user, (a, b) => {
            return String(a).localeCompare(String(b))
          })
        ).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObject(literal)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortObject({ a: 1 })).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObject(user, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<string | number>()
          expectTypeOf(b).toEqualTypeOf<string | number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObject(1)
        // @ts-expect-error the comparator gives a number
        sortObject(user, compareText)
        // @ts-expect-error a comparator is never awaited
        sortObject(user, compareLater)
        // @ts-expect-error it takes no options
        sortObject(user, undefined, { concurrency: 2 })
      })
    })
  })
})
