import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sort } from '../sort'
import { sortAsyncIterable } from '../core/sortAsyncIterable'
import { sortIterable } from '../core/sortIterable'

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
declare const order: () => number
declare const orderLater: () => Promise<number>
declare const giveText: () => string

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
    expect(sort([10, 9, 1])).toEqual([1, 10, 9])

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
      ['a', 9],
      ['b', 10],
    ])
    expect([...sort(tens)]).toEqual([
      ['b', 10],
      ['a', 9],
    ])

    calls.length = 0
    const set = new Set([1, 3, 2])
    const sortedSet = sort(set, descending)
    expect(sortedSet).toBeInstanceOf(Set)
    expect([...sortedSet]).toEqual([3, 2, 1])
    expectValuePairs([1, 2, 3])
    expect([...set]).toEqual([1, 3, 2])
    expect([...sort(new Set([10, 9, 1]))]).toEqual([1, 10, 9])

    calls.length = 0
    const object = { a: 1, b: 3, c: 2 }
    const sortedObject = sort(object, descending)
    expect(Object.keys(sortedObject)).toEqual(['b', 'c', 'a'])
    expect(sortedObject).toEqual({ a: 1, b: 3, c: 2 })
    expect(Object.getPrototypeOf(sortedObject)).toBe(Object.prototype)
    expect(Object.keys(object)).toEqual(['a', 'b', 'c'])
    expectValuePairs([1, 2, 3])
    expect(Object.keys(sort({ a: 9, b: 10 }))).toEqual(['b', 'a'])
  })

  it('should carry its forms for other iterables', () => {
    expect(sort.iterable).toBe(sortIterable)
    expect(sort.asyncIterable).toBe(sortAsyncIterable)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = sort(object)
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', () => {
    const result = sort({ b: 1, 2: 9, 1: 5, a: 0 })
    expect(Object.keys(result)).toEqual(['1', '2', 'a', 'b'])
  })

  it('should put undefined last in an array and a Set, never handing it to the comparator', () => {
    const calls: unknown[] = []
    const ascending = (a: number | undefined, b: number | undefined) => {
      calls.push(a, b)
      return Number(a) - Number(b)
    }
    expect(sort([3, undefined, 1], ascending)).toEqual([1, 3, undefined])
    expect([...sort(new Set([3, undefined, 1]), ascending)]).toEqual([1, 3, undefined])
    expect(calls).not.toContain(undefined)
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sort(numbers)).toEqualTypeOf<number[]>()
        expectTypeOf(sort(readonlyNumbers)).toEqualTypeOf<number[]>()
        expectTypeOf(sort([1, 2, 3] as const)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(sort(map)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sort(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sort(ages)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sort(set)).toEqualTypeOf<Set<number | string>>()
        expectTypeOf(sort(readonlySet)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sort(record)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sort(user)).toEqualTypeOf<User>()
      })
    })

    it('should take a comparator or none', () => {
      typeOnly(() => {
        expectTypeOf(sort(numbers, order)).toEqualTypeOf<number[]>()
        expectTypeOf(sort(map, order)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sort(readonlySet, order)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sort(record, order)).toEqualTypeOf<{ a: number; b: string }>()
      })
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

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        sort(iterable, order)
        // @ts-expect-error a generator has its own function
        sort(generate(), order)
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
