import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { map } from '../src/map'
import { mapAsyncIterable } from '../src/core/mapAsyncIterable'
import { mapIterable } from '../src/core/mapIterable'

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
declare const lookup: Map<string, number | string>
declare const readonlyLookup: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const toText: () => string
declare const identity: <T>(value: T) => T
declare const stringify: (value: number | string) => string
declare const stringifyLater: (value: number | string) => Promise<string>
declare const isBig: (value: number) => boolean
declare const isBigLater: (value: number) => Promise<boolean>

function* generate() {
  yield 1
}

describe(map.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        map([1, 2, 3], (value) => {
          return value * 2
        }),
        [2, 4, 6],
        'an array'
      )
      assert.deepStrictEqual(
        map(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value * 2
          }
        ),
        new Map([
          ['a', 2],
          ['b', 4],
        ]),
        'a Map'
      )
      assert.deepStrictEqual(
        map(new Set([1, 2, 3]), (value) => {
          return value * 2
        }),
        new Set([2, 4, 6]),
        'a Set'
      )
      assert.deepStrictEqual(
        map({ a: 1, b: 2 }, (value) => {
          return value * 2
        }),
        { a: 2, b: 4 },
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const toTextRecorded = (...args: unknown[]) => {
      calls.push(args)
      return String(args[0])
    }

    const array = [1, 2, 3]
    const mapped = map(array, toTextRecorded)
    expect(Array.isArray(mapped)).toBe(true)
    expect(mapped).toEqual(['1', '2', '3'])
    expect(mapped).not.toBe(array)
    expect(array).toEqual([1, 2, 3])
    expect(calls).toEqual([
      [1, 0, array],
      [2, 1, array],
      [3, 2, array],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const lookupOfNumbers = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const mappedMap = map(lookupOfNumbers, toTextRecorded)
    expect(mappedMap).toBeInstanceOf(Map)
    expect([...mappedMap]).toEqual([
      ['a', '1'],
      ['b', '2'],
    ])
    expect(calls).toEqual([
      [1, 'a', lookupOfNumbers],
      [2, 'b', lookupOfNumbers],
    ])
    expect(calls[0]?.[2]).toBe(lookupOfNumbers)

    calls.length = 0
    const setOfNumbers = new Set([1, 2])
    const mappedSet = map(setOfNumbers, toTextRecorded)
    expect(mappedSet).toBeInstanceOf(Set)
    expect([...mappedSet]).toEqual(['1', '2'])
    expect(calls).toEqual([
      [1, 1, setOfNumbers],
      [2, 2, setOfNumbers],
    ])
    expect(calls[0]?.[2]).toBe(setOfNumbers)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const mappedObject = map(object, toTextRecorded)
    expect(mappedObject).toEqual({ a: '1', b: '2' })
    expect(Object.getPrototypeOf(mappedObject)).toBe(Object.prototype)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const mapped = map(object, (value) => {
      return value * 2
    })
    expect(Object.keys(mapped)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(mapped)).toBe(Object.prototype)
  })

  it('should carry its forms for other iterables', () => {
    expect(map.iterable).toBe(mapIterable)
    expect(map.asyncIterable).toBe(mapAsyncIterable)
  })

  it('should refuse a custom ReadonlyMap and a URLSearchParams, which compile, and say how to give them', () => {
    class Lookup implements ReadonlyMap<string, number> {
      readonly #entries = new Map([['a', 1]])
      readonly size = 1
      get(key: string) {
        return this.#entries.get(key)
      }
      has(key: string) {
        return this.#entries.has(key)
      }
      keys() {
        return this.#entries.keys()
      }
      values() {
        return this.#entries.values()
      }
      entries() {
        return this.#entries.entries()
      }
      forEach() {}
      [Symbol.iterator]() {
        return this.entries()
      }
    }
    const refusal = new TypeError(
      'map takes an array, a Map, a Set or a plain object, not an object that is like a Map but is none: give new Map(object).'
    )
    expect(() => {
      return map(new Lookup(), String)
    }).toThrow(refusal)
    expect(() => {
      return map(new URLSearchParams('a=1'), String)
    }).toThrow(refusal)
    expect(map(new Map(new Lookup()), String)).toEqual(new Map([['a', '1']]))
  })

  it('should refuse a string, null and an instance of a class, and say what to do', () => {
    const loose = map as (collection: unknown, mapper: () => number) => unknown
    const one = () => {
      return 1
    }
    expect(() => {
      return loose('ab', one)
    }).toThrow('a string goes to map.iterable.')
    expect(() => {
      return loose(null, one)
    }).toThrow('not null: for none, give an empty one.')
    expect(() => {
      return loose(new Date(), one)
    }).toThrow('not an instance of Date.')
  })

  it('should make values of a Set that map to the same one a single value', () => {
    const result = map(new Set([1, 2, 3]), (value) => {
      return value % 2
    })
    expect([...result]).toEqual([1, 0])
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = map(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.length
    })
    expect(result).toEqual({ 1: 3, 2: 3 })
    expectTypeOf(result).toEqualTypeOf<{ 1: number; 2: number }>()
  })

  it('should keep an optional key of an object optional, and leave out a symbol key', () => {
    const symbol = Symbol('s')
    const options: { a?: number; readonly b: string; [symbol]: number } = { b: 'x', [symbol]: 1 }
    const result = map(options, (value) => {
      return value !== undefined
    })
    expect(result).toEqual({ b: true })
    expect(result.a).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ a?: boolean; b: boolean }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(map(numbers, stringify)).toEqualTypeOf<string[]>()
        expectTypeOf(map(readonlyNumbers, isBig)).toEqualTypeOf<boolean[]>()
        expectTypeOf(map([1, 2, 3] as const, identity)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(map(lookup, stringify)).toEqualTypeOf<Map<string, string>>()
        expectTypeOf(map(readonlyLookup, stringify)).toEqualTypeOf<Map<string, string>>()
        expectTypeOf(map(ages, stringify)).toEqualTypeOf<Map<string, string>>()
        expectTypeOf(map(set, stringify)).toEqualTypeOf<Set<string>>()
        expectTypeOf(map(readonlySet, stringify)).toEqualTypeOf<Set<string>>()
        expectTypeOf(map(record, stringify)).toEqualTypeOf<{ a: string; b: string }>()
        expectTypeOf(map(user, stringify)).toEqualTypeOf<{ name: string; age: string }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        map(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return value
        })
        map(lookup, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return value
        })
        map(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return value
        })
        map(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return value
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(map(anything, toText)).toBeAny()
        map(anything, (value, key) => {
          expectTypeOf(value).toBeAny()
          expectTypeOf(key).toBeAny()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        map(iterable, toText)
        // @ts-expect-error a generator has its own function
        map(generate(), toText)
        // @ts-expect-error a Promise is to be awaited first
        map(later, toText)
        // @ts-expect-error an AsyncIterable is no plain object
        map(stream, toText)
        // @ts-expect-error a Date is no plain object
        map(new Date(), toText)
        // @ts-expect-error a function is no plain object
        map(toText, toText)
        // @ts-expect-error a class is no plain object
        map(Date, toText)
        // @ts-expect-error a string has its own function
        map('ab', toText)
        // @ts-expect-error a typed array has its own function
        map(new Uint8Array(2), toText)
        // @ts-expect-error a sync form takes no options
        map(numbers, toText, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(map.iterable).toEqualTypeOf<typeof mapIterable>()
        expectTypeOf(map.asyncIterable).toEqualTypeOf<typeof mapAsyncIterable>()
      })
    })
  })
})
