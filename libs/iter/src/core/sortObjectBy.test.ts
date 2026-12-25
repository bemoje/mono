import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortObjectBy } from './sortObjectBy'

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
declare const toNumber: () => number
declare const toObject: () => object
declare const toLater: () => Promise<number>

describe(sortObjectBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        Object.entries(
          sortObjectBy({ a: 'ccc', b: 'a' }, (word) => {
            return word.length
          })
        ),
        [
          ['b', 'a'],
          ['a', 'ccc'],
        ],
        'by the value'
      )
    }).not.toThrow()
  })
  it('should give an object ordered by what the selector gives', () => {
    const input = { a: 2, b: 3, c: 1 }
    const result = sortObjectBy(input, {
      by: (value) => {
        return -value
      },
      numeric: true,
    })
    expect(Object.entries(result)).toEqual([
      ['b', 3],
      ['a', 2],
      ['c', 1],
    ])
    expect(result).not.toBe(input)
    expect(Object.keys(input)).toEqual(['a', 'b', 'c'])
  })
  it('should hand the callback the object', () => {
    const object = { a: 1 }
    const calls: unknown[][] = []
    sortObjectBy(object, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([[1, 'a', object]])
    expect(calls[0][2]).toBe(object)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = sortObjectBy(withProto, (value) => {
      return value
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should put keys that look like whole numbers first', () => {
    expect(
      Object.keys(
        sortObjectBy({ b: 1, 2: 9, 1: 5, a: 0 }, (value) => {
          return value
        })
      )
    ).toEqual(['1', '2', 'a', 'b'])
  })

  it('should order by a later key the properties that the earlier keys rank the same, each key as it says', () => {
    const object = { b: 1, c: 2, a: 1 }
    const calls: unknown[][] = []
    const result = sortObjectBy(
      object,
      {
        by: (value) => {
          return value
        },
        descending: true,
      },
      (...args) => {
        calls.push(args)
        return args[1]
      }
    )
    expect(Object.keys(result)).toEqual(['c', 'a', 'b'])
    expect(calls).toEqual([
      [1, 'b', object],
      [2, 'c', object],
      [1, 'a', object],
    ])
  })

  it('should take the name of a property of the value as a key', () => {
    const object = { x: { name: 'Bo', age: 7 }, y: { name: 'Ann', age: 31 }, z: { name: 'Ann', age: 5 } }
    expect(Object.keys(sortObjectBy(object, 'name', { by: 'age', numeric: true, descending: true }))).toEqual([
      'y',
      'z',
      'x',
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectBy(user, String)).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectBy(user, (value, key) => {
            return key
          })
        ).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectBy(user, (value) => {
            return BigInt(String(value).length)
          })
        ).toEqualTypeOf<User>()
        expectTypeOf(
          sortObjectBy(user, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<User>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortObjectBy(literal, toNumber)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortObjectBy({ a: 1 }, toNumber)).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortObjectBy(user, (value, key, object) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(object).toEqualTypeOf<User>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is no object
        sortObjectBy(1, toNumber)
        // @ts-expect-error an object has no string to be ordered by
        sortObjectBy(user, toObject)
        // @ts-expect-error a sync form takes no promise
        sortObjectBy(user, toLater)
        // @ts-expect-error it takes no options
        sortObjectBy(user, toNumber, { concurrency: 2 })
      })
    })
  })
})
