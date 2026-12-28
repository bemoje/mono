import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filter } from '../filter'
import { filterAsyncIterable } from '../core/filterAsyncIterable'
import { filterIterable } from '../core/filterIterable'
import { it } from 'vitest'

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
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>
declare const isText: (value: unknown) => value is string
declare const isNumber: (value: unknown) => value is number

function* generate() {
  yield 1
}

describe(filter.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filter([1, 2, 3], (value) => {
          return value > 1
        }),
        [2, 3],
        'an array'
      )
      assert.deepStrictEqual(
        filter(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 1
          }
        ),
        new Map([['b', 2]]),
        'a Map'
      )
      assert.deepStrictEqual(
        filter(new Set([1, 2, 3]), (value) => {
          return value > 1
        }),
        new Set([2, 3]),
        'a Set'
      )
      assert.deepStrictEqual(
        filter({ a: 1, b: 2 }, (value) => {
          return value > 1
        }),
        { b: 2 },
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const keepGreaterThanOne = (...args: unknown[]) => {
      calls.push(args)
      return (args[0] as number) > 1
    }

    const array = [1, 2, 3]
    const kept = filter(array, keepGreaterThanOne)
    expect(Array.isArray(kept)).toBe(true)
    expect(kept).toEqual([2, 3])
    expect(kept).not.toBe(array)
    expect(array).toEqual([1, 2, 3])
    expect(calls).toEqual([
      [1, 0, array],
      [2, 1, array],
      [3, 2, array],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const keptMap = filter(map, keepGreaterThanOne)
    expect(keptMap).toBeInstanceOf(Map)
    expect([...keptMap]).toEqual([['b', 2]])
    expect(calls).toEqual([
      [1, 'a', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    const keptSet = filter(set, keepGreaterThanOne)
    expect(keptSet).toBeInstanceOf(Set)
    expect([...keptSet]).toEqual([2])
    expect(calls).toEqual([
      [1, 1, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const keptObject = filter(object, keepGreaterThanOne)
    expect(keptObject).toEqual({ b: 2 })
    expect(Object.getPrototypeOf(keptObject)).toBe(Object.prototype)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should carry its forms for other iterables', () => {
    expect(filter.iterable).toBe(filterIterable)
    expect(filter.asyncIterable).toBe(filterAsyncIterable)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = filter(object, () => {
      return true
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(filter(numbers, keep)).toEqualTypeOf<number[]>()
        expectTypeOf(filter(readonlyNumbers, keep)).toEqualTypeOf<number[]>()
        expectTypeOf(filter([1, 2, 3] as const, keep)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(filter(map, keep)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(filter(readonlyMap, keep)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filter(ages, keep)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filter(set, keep)).toEqualTypeOf<Set<number | string>>()
        expectTypeOf(filter(readonlySet, keep)).toEqualTypeOf<Set<number>>()
        expectTypeOf(filter(record, keep)).toEqualTypeOf<Partial<{ a: number; b: string }>>()
        expectTypeOf(filter(user, keep)).toEqualTypeOf<Partial<User>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(filter(mixed, isText)).toEqualTypeOf<string[]>()
        expectTypeOf(filter(map, isNumber)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filter(set, isText)).toEqualTypeOf<Set<string>>()
        expectTypeOf(filter(record, isText)).toEqualTypeOf<Partial<{ b: string }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filter(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        filter(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        filter(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
        filter(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        filter(iterable, keep)
        // @ts-expect-error a generator has its own function
        filter(generate(), keep)
        // @ts-expect-error a string has its own function
        filter('ab', keep)
        // @ts-expect-error a typed array has its own function
        filter(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        filter(numbers, keepLater)
        // @ts-expect-error a sync form takes no options
        filter(numbers, keep, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(filter.iterable).toEqualTypeOf<typeof filterIterable>()
        expectTypeOf(filter.asyncIterable).toEqualTypeOf<typeof filterAsyncIterable>()
      })
    })
  })
})
