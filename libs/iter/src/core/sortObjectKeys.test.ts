import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObjectKeys } from './sortObjectKeys'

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
declare const compareText: (a: string, b: string) => string
declare const compareLater: (a: string, b: string) => Promise<number>

describe(sortObjectKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        Object.entries(sortObjectKeys({ b: 1, a: 3 })),
        [
          ['a', 3],
          ['b', 1],
        ],
        'by the keys'
      )
      assert.deepStrictEqual(
        Object.entries(
          sortObjectKeys({ a: 1, b: 3 }, (x, y) => {
            return y.localeCompare(x)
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
  it('should give an object ordered by its keys', () => {
    const input = { c: 1, a: 2, b: 3 }
    const result = sortObjectKeys(input)
    expect(Object.entries(result)).toEqual([
      ['a', 2],
      ['b', 3],
      ['c', 1],
    ])
    expect(
      Object.keys(
        sortObjectKeys(input, (x, y) => {
          return y.localeCompare(x)
        })
      )
    ).toEqual(['c', 'b', 'a'])
    expect(result).not.toBe(input)
    expect(Object.keys(input)).toEqual(['c', 'a', 'b'])
  })
  it('should keep an own __proto__ key as an own key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = sortObjectKeys(withProto)
    expect(Object.keys(result)).toEqual(['__proto__', 'a', 'b'])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should put keys that look like whole numbers first', () => {
    const result = sortObjectKeys({ a: 0, 1: 1, 2: 2, b: 3 }, (x, y) => {
      return y.localeCompare(x)
    })
    expect(Object.keys(result)).toEqual(['1', '2', 'b', 'a'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectKeys(user)).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectKeys(user, (a, b) => {
            return a.localeCompare(b)
          })
        ).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectKeys(literal)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortObjectKeys({ a: 1 })).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObjectKeys(user, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(b).toEqualTypeOf<'name' | 'age'>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObjectKeys(1)
        // @ts-expect-error the comparator gives a number
        sortObjectKeys(user, compareText)
        // @ts-expect-error a comparator is never awaited
        sortObjectKeys(user, compareLater)
        // @ts-expect-error it takes no options
        sortObjectKeys(user, undefined, { concurrency: 2 })
      })
    })
  })
})
