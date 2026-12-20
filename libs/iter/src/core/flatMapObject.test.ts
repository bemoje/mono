import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapObject } from './flatMapObject'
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
declare const literal: { a: number; b: number }
declare const map: Map<string, number>
declare const toPairs: (value: unknown, key: string) => [string, boolean][]
declare const giveNumbers: () => number[]
declare const givePairsLater: () => Promise<[string, number][]>

describe(flatMapObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        flatMapObject({ a: 1, b: 2 }, (value, key) => {
          return [[key.toUpperCase(), value * 2]]
        }),
        { A: 2, B: 4 },
        'key and value together'
      )
      assert.deepStrictEqual(
        flatMapObject({ a: 1, b: 2 }, (value, key) => {
          return value > 1 ? [[key, value]] : []
        }),
        { b: 2 },
        'none for an entry'
      )
    }).not.toThrow()
  })
  it('should give an object of the pairs the mapper gives, a later key over an earlier one', () => {
    const result = flatMapObject({ a: 1, b: 2 }, (value, key) => {
      return [
        ['x', value],
        [`${key}!`, value],
      ]
    })
    expect(Object.entries(result)).toEqual([
      ['x', 2],
      ['a!', 1],
      ['b!', 2],
    ])
  })
  it('should hand the callback the object', () => {
    const object = { a: 1 }
    const calls: unknown[][] = []
    flatMapObject(object, (...args) => {
      calls.push(args)
      return []
    })
    expect(calls).toEqual([[1, 'a', object]])
    expect(calls[0][2]).toBe(object)
  })
  it('should keep an own __proto__ key as an own key', () => {
    const object = JSON.parse('{"__proto__": 1, "a": 2}') as Record<string, number>
    const result = flatMapObject(object, (value, key) => {
      return [[key, value]]
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapObject(literal, (value, key) => {
            return [[key, String(value)]] as const
          })
        ).toEqualTypeOf<{ a: string; b: string }>()
        expectTypeOf(
          flatMapObject(literal, (value, key) => {
            return [[key.toUpperCase(), value]] as const
          })
        ).toEqualTypeOf<{ [key: string]: number }>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapObject(user, toPairs)).toEqualTypeOf<{ [key: string]: boolean }>()
        expectTypeOf(flatMapObject({ a: 1 }, toPairs)).toEqualTypeOf<{ [key: string]: boolean }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapObject(user, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<string | number>()
          expectTypeOf(key).toEqualTypeOf<'name' | 'age'>()
          expectTypeOf(container).toEqualTypeOf<User>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a string is no object
        flatMapObject('ab', toPairs)
        // @ts-expect-error the mapper gives pairs
        flatMapObject(user, giveNumbers)
        // @ts-expect-error a sync form takes no promise
        flatMapObject(user, givePairsLater)
        // @ts-expect-error it takes no options
        flatMapObject(user, toPairs, { concurrency: 2 })
        // @ts-expect-error the keys of a Map's entries are not what the callback gets
        flatMapObject(map, (value: number) => {
          return [['a', value]]
        })
      })
    })
  })
})
