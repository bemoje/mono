import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sort } from '../src/sort'
import { sortAsyncIterable } from '../src/core/sortAsyncIterable'
import { sortIterable } from '../src/core/sortIterable'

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
declare const readonlyNumbers: readonly number[]
declare const mixed: (number | string)[]
declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const order: () => number
declare const orderLater: () => Promise<number>
declare const giveText: () => string
declare const flag: boolean
declare const orderAny: (a: any, b: any) => number
declare const maybeOrder: (() => number) | undefined

function* generate() {
  yield 1
}

describe(sort.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sort([3, 1, 2], (a, b) => {
          return b - a
        }),
        [3, 2, 1],
        'an array'
      )
      assert.deepStrictEqual(
        sort(
          new Map([
            ['x', 2],
            ['y', 1],
          ]),
          (a, b) => {
            return a - b
          }
        ),
        new Map([
          ['y', 1],
          ['x', 2],
        ]),
        'a Map'
      )
      assert.deepStrictEqual(
        sort(new Set([3, 1, 2]), (a, b) => {
          return a - b
        }),
        new Set([1, 2, 3]),
        'a Set'
      )
      assert.deepStrictEqual(
        Object.keys(
          sort({ b: 2, a: 1 }, (a, b) => {
            return a - b
          })
        ),
        ['a', 'b'],
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const descending = (...args: unknown[]) => {
      calls.push(args)
      return (args[1] as number) - (args[0] as number)
    }
    const expectValuePairs = (values: number[]) => {
      expect(calls.length).toBeGreaterThan(0)
      for (const args of calls) {
        expect(args).toHaveLength(2)
        expect(values).toContain(args[0])
        expect(values).toContain(args[1])
      }
    }

    const array = [1, 3, 2]
    const sorted = sort(array, descending)
    expect(Array.isArray(sorted)).toBe(true)
    expect(sorted).toEqual([3, 2, 1])
    expect(sorted).not.toBe(array)
    expect(array).toEqual([1, 3, 2])
    expectValuePairs(array)
    expect(sort(['10', '9', '1'])).toEqual(['1', '10', '9'])

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 3],
      ['c', 2],
    ])
    const sortedMap = sort(map, descending)
    expect(sortedMap).toBeInstanceOf(Map)
    expect([...sortedMap]).toEqual([
      ['b', 3],
      ['c', 2],
      ['a', 1],
    ])
    expectValuePairs([1, 2, 3])
    const tens = new Map([
      ['a', '9'],
      ['b', '10'],
    ])
    expect([...sort(tens)]).toEqual([
      ['b', '10'],
      ['a', '9'],
    ])

    calls.length = 0
    const set = new Set([1, 3, 2])
    const sortedSet = sort(set, descending)
    expect(sortedSet).toBeInstanceOf(Set)
    expect([...sortedSet]).toEqual([3, 2, 1])
    expectValuePairs([1, 2, 3])
    expect([...set]).toEqual([1, 3, 2])
    expect([...sort(new Set(['10', '9', '1']))]).toEqual(['1', '10', '9'])

    calls.length = 0
    const object = { a: 1, b: 3, c: 2 }
    const sortedObject = sort(object, descending)
    expect(Object.keys(sortedObject)).toEqual(['b', 'c', 'a'])
    expect(sortedObject).toEqual({ a: 1, b: 3, c: 2 })
    expect(Object.getPrototypeOf(sortedObject)).toBe(Object.prototype)
    expect(Object.keys(object)).toEqual(['a', 'b', 'c'])
    expectValuePairs([1, 2, 3])
    expect(Object.keys(sort({ a: '9', b: '10' }))).toEqual(['b', 'a'])
  })

  it('should carry its forms for other iterables', () => {
    expect(sort.iterable).toBe(sortIterable)
    expect(sort.asyncIterable).toBe(sortAsyncIterable)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"b":"1","__proto__":"0","a":"2"}') as Record<string, string>
    const result = sort(object)
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', () => {
    const result = sort({ b: '1', 2: '9', 1: '5', a: '0' })
    expect(Object.keys(result)).toEqual(['1', '2', 'a', 'b'])
  })

  it('should put undefined last in each kind, never handing it to the comparator', () => {
    const calls: unknown[] = []
    const ascending = (a: number | undefined, b: number | undefined) => {
      calls.push(a, b)
      return Number(a) - Number(b)
    }
    expect(sort([3, undefined, 1], ascending)).toEqual([1, 3, undefined])
    expect([...sort(new Set([3, undefined, 1]), ascending)]).toEqual([1, 3, undefined])
    const map = new Map([
      ['a', 3],
      ['b', undefined],
      ['c', 1],
    ])
    expect([...sort(map, ascending).keys()]).toEqual(['c', 'a', 'b'])
    expect(Object.keys(sort(Object.fromEntries(map), ascending))).toEqual(['c', 'a', 'b'])
    expect(calls).not.toContain(undefined)
  })

  it('should refuse a Date and an instance of a class, whose copy would have no methods', () => {
    class Point {
      x = 'a'
      toText() {
        return this.x
      }
    }
    expect(() => {
      // @ts-expect-error a Date is no plain object
      return sort(new Date(), () => {
        return 0
      })
    }).toThrow('not an instance of Date.')
    expect(() => {
      return sort(new Point() as object, () => {
        return 0
      })
    }).toThrow('not an instance of Point: spread it for its own fields, { ...object }.')
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = sort(numbered, (a, b) => {
      return a < b ? 1 : -1
    })
    expect(result).toEqual(numbered)
    expectTypeOf(result).toEqualTypeOf<{ 1: string; 2: string }>()
  })

  it('should leave the symbol keys of an object out, also in the type', () => {
    const marked = { b: 'x', a: 'x', [Symbol.toStringTag]: 'Marked' }
    const result = sort(marked)
    expect(Object.getOwnPropertySymbols(result)).toEqual([])
    expect(result).toEqual({ b: 'x', a: 'x' })
    expectTypeOf(result).toEqualTypeOf<{ b: string; a: string }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sort(numbers, order)).toEqualTypeOf<number[]>()
        expectTypeOf(sort(readonlyNumbers, order)).toEqualTypeOf<number[]>()
        expectTypeOf(sort([1, 2, 3] as const, order)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(sort(map, order)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sort(readonlyMap, order)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sort(ages, order)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sort(set, order)).toEqualTypeOf<Set<number | string>>()
        expectTypeOf(sort(readonlySet, order)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sort(record, order)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sort(user, order)).toEqualTypeOf<User>()
      })
    })

    it('should take no comparator for strings, booleans, null and undefined', () => {
      typeOnly(() => {
        expectTypeOf(sort(['b', 'a'])).toEqualTypeOf<string[]>()
        expectTypeOf(sort(['b', 'a'] as const)).toEqualTypeOf<('a' | 'b')[]>()
        expectTypeOf(sort([flag, null, undefined])).toEqualTypeOf<(boolean | null | undefined)[]>()
        expectTypeOf(sort(new Map([[1, 'a']]))).toEqualTypeOf<Map<number, string>>()
        expectTypeOf(sort(new Set(['a']))).toEqualTypeOf<Set<string>>()
        expectTypeOf(sort({ a: 'x', b: flag })).toEqualTypeOf<{ a: string; b: boolean }>()
        expectTypeOf(sort(['a'], maybeOrder)).toEqualTypeOf<string[]>()
        expectTypeOf(sort.iterable(new Set(['a']))).toEqualTypeOf<string[]>()
      })
    })

    it('should need a comparator for a number, a bigint, a Date and an object', () => {
      typeOnly(() => {
        // @ts-expect-error numbers
        sort(numbers)
        // @ts-expect-error a number among strings
        sort(mixed)
        // @ts-expect-error bigints
        sort([1n])
        // @ts-expect-error Dates
        sort([new Date()])
        // @ts-expect-error objects
        sort([{ x: 1 }])
        // @ts-expect-error a Map of numbers
        sort(readonlyMap)
        // @ts-expect-error a Map of objects
        sort(new Map([['a', { x: 1 }]]))
        // @ts-expect-error a Set of numbers
        sort(readonlySet)
        // @ts-expect-error an object with a number
        sort(record)
        // @ts-expect-error an object with a Date
        sort({ a: new Date() })
        // @ts-expect-error a comparator that may be missing
        sort(numbers, maybeOrder)
        // @ts-expect-error an iterable of numbers
        sort.iterable(numbers)
      })
    })

    it('should work in a generic function, with a comparator', () => {
      const byText = <T>(values: readonly T[]) => {
        return sort(values, (a, b) => {
          return String(a) < String(b) ? -1 : 1
        })
      }
      expect(byText([2, 10])).toEqual([10, 2])
      expectTypeOf(byText<number>).returns.toEqualTypeOf<number[]>()
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sort(mixed, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number | string>()
          expectTypeOf(b).toEqualTypeOf<number | string>()
          return 0
        })
        sort(map, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number | string>()
          expectTypeOf(b).toEqualTypeOf<number | string>()
          return 0
        })
        sort(set, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number | string>()
          expectTypeOf(b).toEqualTypeOf<number | string>()
          return 0
        })
        sort(record, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number | string>()
          expectTypeOf(b).toEqualTypeOf<number | string>()
          return 0
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(sort(anything, order)).toBeAny()
        expectTypeOf(sort(anything)).toBeAny()
        expectTypeOf(sort(numbers, orderAny)).toEqualTypeOf<number[]>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        sort(iterable, order)
        // @ts-expect-error a generator has its own function
        sort(generate(), order)
        // @ts-expect-error a Promise is to be awaited first
        sort(later, order)
        // @ts-expect-error an AsyncIterable is no plain object
        sort(stream, order)
        // @ts-expect-error a string has its own function
        sort('ab', order)
        // @ts-expect-error a typed array has its own function
        sort(new Uint8Array(2), order)
        // @ts-expect-error the comparator gives a number
        sort(numbers, giveText)
        // @ts-expect-error a comparator gives no promise
        sort(numbers, orderLater)
        // @ts-expect-error a sync form takes no options
        sort(numbers, order, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(sort.iterable).toEqualTypeOf<typeof sortIterable>()
        expectTypeOf(sort.asyncIterable).toEqualTypeOf<typeof sortAsyncIterable>()
      })
    })
  })
})
