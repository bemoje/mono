import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortKeys } from '../src/sortKeys'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
}
class Ages extends Map<string, number> {}

declare const numbers: number[]
declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const order: () => number
declare const orderLater: () => Promise<number>
declare const giveText: () => string
declare const maybeOrder: (() => number) | undefined

function* generate() {
  yield 1
}

describe(sortKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sortKeys(
          new Map([
            ['b', 1],
            ['a', 2],
          ])
        ),
        new Map([
          ['a', 2],
          ['b', 1],
        ]),
        'a Map'
      )
      assert.deepStrictEqual(
        Object.keys(
          sortKeys({ a: 1, b: 2 }, (a, b) => {
            return b.localeCompare(a)
          })
        ),
        ['b', 'a'],
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const descending = (...args: unknown[]) => {
      calls.push(args)
      return (args[1] as string).localeCompare(args[0] as string)
    }
    const expectKeyPairs = (keys: string[]) => {
      expect(calls.length).toBeGreaterThan(0)
      for (const args of calls) {
        expect(args).toHaveLength(2)
        expect(keys).toContain(args[0])
        expect(keys).toContain(args[1])
      }
    }

    const map = new Map([
      ['a', 1],
      ['c', 3],
      ['b', 2],
    ])
    const sortedMap = sortKeys(map, descending)
    expect(sortedMap).toBeInstanceOf(Map)
    expect(sortedMap).not.toBe(map)
    expect([...sortedMap]).toEqual([
      ['c', 3],
      ['b', 2],
      ['a', 1],
    ])
    expect([...map.keys()]).toEqual(['a', 'c', 'b'])
    expectKeyPairs(['a', 'b', 'c'])
    expect([...sortKeys(map).keys()]).toEqual(['a', 'b', 'c'])

    calls.length = 0
    const object = { a: 1, c: 3, b: 2 }
    const sortedObject = sortKeys(object, descending)
    expect(Object.keys(sortedObject)).toEqual(['c', 'b', 'a'])
    expect(sortedObject).toEqual({ a: 1, b: 2, c: 3 })
    expect(Object.getPrototypeOf(sortedObject)).toBe(Object.prototype)
    expect(Object.keys(object)).toEqual(['a', 'c', 'b'])
    expectKeyPairs(['a', 'b', 'c'])
    expect(Object.keys(sortKeys(object))).toEqual(['a', 'b', 'c'])
  })

  it('should refuse a collection it has no form for', () => {
    const loose = sortKeys as (collection: object) => unknown
    expect(() => {
      return loose([1])
    }).toThrow(TypeError)
    expect(() => {
      return loose(new Set([1]))
    }).toThrow(TypeError)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = sortKeys(object)
    expect(Object.keys(result)).toEqual(['__proto__', 'a', 'b'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', () => {
    const result = sortKeys({ a: 0, 1: 1, 2: 2, b: 3 }, (a, b) => {
      return b.localeCompare(a)
    })
    expect(Object.keys(result)).toEqual(['1', '2', 'b', 'a'])
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = sortKeys(numbered, (a, b) => {
      expectTypeOf(a).toEqualTypeOf<'1' | '2'>()
      return a < b ? 1 : -1
    })
    expect(result).toEqual(numbered)
    expectTypeOf(result).toEqualTypeOf<{ 1: string; 2: string }>()
  })

  it('should leave the symbol keys of an object out, also in the type', () => {
    const marked = { b: 'x', a: 'x', [Symbol.toStringTag]: 'Marked' }
    const result = sortKeys(marked)
    expect(Object.getOwnPropertySymbols(result)).toEqual([])
    expect(result).toEqual({ b: 'x', a: 'x' })
    expectTypeOf(result).toEqualTypeOf<{ b: string; a: string }>()
  })

  it('should put an undefined key of a Map last, never handing it to the comparator', () => {
    const calls: unknown[] = []
    const byKey = new Map([
      [3, 'c'],
      [undefined, 'none'],
      [1, 'a'],
    ])
    const sorted = sortKeys(byKey, (a, b) => {
      calls.push(a, b)
      return Number(a) - Number(b)
    })
    expect([...sorted.keys()]).toEqual([1, 3, undefined])
    expect(calls).not.toContain(undefined)
  })

  it('should order the keys of a Map that are no strings by the comparator', () => {
    const byNumber = new Map([
      [10, 'ten'],
      [9, 'nine'],
      [1, 'one'],
    ])
    const sorted = sortKeys(byNumber, (a, b) => {
      return a - b
    })
    expect([...sorted.keys()]).toEqual([1, 9, 10])
    expectTypeOf(sorted).toEqualTypeOf<Map<number, string>>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sortKeys(map)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sortKeys(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortKeys(ages)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortKeys(record)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortKeys(user)).toEqualTypeOf<User>()
      })
    })

    it('should take a comparator or none', () => {
      typeOnly(() => {
        expectTypeOf(sortKeys(map, order)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sortKeys(record, order)).toEqualTypeOf<{ a: number; b: string }>()
      })
    })

    it('should need a comparator for a Map whose keys are numbers, bigints, Dates or objects', () => {
      typeOnly(() => {
        // @ts-expect-error numbers
        sortKeys(new Map([[1, 'a']]))
        // @ts-expect-error a number among strings
        sortKeys(new Map<number | string, number>())
        // @ts-expect-error bigints
        sortKeys(new Map([[1n, 'a']]))
        // @ts-expect-error Dates
        sortKeys(new Map([[new Date(), 'a']]))
        // @ts-expect-error objects
        sortKeys(new Map([[{ x: 1 }, 'a']]))
        // @ts-expect-error a comparator that may be missing
        sortKeys(new Map([[1, 'a']]), maybeOrder)
        expectTypeOf(sortKeys(map, maybeOrder)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sortKeys(new Map([[true, 1]]))).toEqualTypeOf<Map<boolean, number>>()
        // The number keys of an object are strings
        expectTypeOf(sortKeys({ 1: 'a', 2: 'b' })).toEqualTypeOf<{ 1: string; 2: string }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortKeys(map, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<string>()
          expectTypeOf(b).toEqualTypeOf<string>()
          return 0
        })
        sortKeys(record, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(b).toEqualTypeOf<'a' | 'b'>()
          return 0
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(sortKeys(anything, order)).toBeAny()
        expectTypeOf(sortKeys(anything)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        sortKeys(iterable, order)
        // @ts-expect-error a generator has its own function
        sortKeys(generate(), order)
        // @ts-expect-error a Promise is to be awaited first
        sortKeys(later, order)
        // @ts-expect-error an AsyncIterable is no plain object
        sortKeys(stream, order)
        // @ts-expect-error a string has its own function
        sortKeys('ab', order)
        // @ts-expect-error a typed array has its own function
        sortKeys(new Uint8Array(2), order)
        // @ts-expect-error an array has no keys to sort by
        sortKeys(numbers, order)
        // @ts-expect-error a Set has no keys to sort by
        sortKeys(set, order)
        // @ts-expect-error the comparator gives a number
        sortKeys(map, giveText)
        // @ts-expect-error a comparator gives no promise
        sortKeys(map, orderLater)
        // @ts-expect-error a sync form takes no options
        sortKeys(map, order, { concurrency: 2 })
      })
    })
  })
})
