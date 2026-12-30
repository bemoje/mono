import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filter } from '../src/filter'
import { filterAsyncIterable } from '../src/core/filterAsyncIterable'
import { filterIterable } from '../src/core/filterIterable'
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
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const names: Record<number, string>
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

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = filter(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.endsWith('o')
    })
    expect(result).toEqual({ 2: 'two' })
    expectTypeOf(result).toEqualTypeOf<{ 1?: string; 2?: string }>()
  })

  it('should hand over no symbol key of an object, and leave it out', () => {
    const keys: string[] = []
    const result = filter({ a: 1, [Symbol('s')]: 2 }, (_value, key) => {
      keys.push(key)
      return true
    })
    expect(keys).toEqual(['a'])
    expect(Object.getOwnPropertySymbols(result)).toEqual([])
  })

  it('should give a record for a record, with no undefined in its values', () => {
    const counts: Record<string, number> = { a: 1, b: 2 }
    const result: Record<string, number> = filter(counts, (value) => {
      return value !== 1
    })
    expect(result).toEqual({ b: 2 })
    expectTypeOf(
      filter(counts, (value) => {
        return value !== 1
      })
    ).toEqualTypeOf<Record<string, number>>()
    const withKnownKey: { a: number; [key: string]: number } = { a: 1 }
    const kept = filter(withKnownKey, (value) => {
      return value !== 1
    })
    expect(kept.a).toBeUndefined()
    expectTypeOf(kept.a).toEqualTypeOf<number | undefined>()
  })

  it('should narrow the values of a record by a type guard', () => {
    const counts: Record<string, number | undefined> = { a: 1, b: undefined }
    const result = filter(counts, (value) => {
      return value !== undefined
    })
    expect(result).toEqual({ a: 1 })
    expectTypeOf(result).toEqualTypeOf<Record<string, number>>()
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

    it('should give a record of number keys for one', () => {
      typeOnly(() => {
        expectTypeOf(filter(names, keep)).toEqualTypeOf<Record<number, string>>()
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(filter(anything, keep)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        filter(iterable, keep)
        // @ts-expect-error a generator has its own function
        filter(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        filter(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        filter(stream, keep)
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
