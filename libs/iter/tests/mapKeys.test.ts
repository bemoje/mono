import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapKeys } from '../src/mapKeys'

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
declare const lookup: Map<string, number | string>
declare const readonlyLookup: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const upper: (key: string) => string
declare const toNumber: (key: string) => number
declare const toSymbol: (key: string) => symbol
declare const toUpperKey: (key: string) => 'A' | 'B'

function* generate() {
  yield 1
}

describe(mapKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapKeys(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (key) => {
            return key.toUpperCase()
          }
        ),
        new Map([
          ['A', 1],
          ['B', 2],
        ]),
        'a Map'
      )
      assert.deepStrictEqual(
        mapKeys({ a: 1, b: 2 }, (key) => {
          return key.toUpperCase()
        }),
        { A: 1, B: 2 },
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const toUpperRecorded = (...args: unknown[]) => {
      calls.push(args)
      return String(args[0]).toUpperCase()
    }

    const lookupOfNumbers = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const mappedMap = mapKeys(lookupOfNumbers, toUpperRecorded)
    expect(mappedMap).toBeInstanceOf(Map)
    expect([...mappedMap]).toEqual([
      ['A', 1],
      ['B', 2],
    ])
    expect([...lookupOfNumbers]).toEqual([
      ['a', 1],
      ['b', 2],
    ])
    expect(calls).toEqual([
      ['a', 1, lookupOfNumbers],
      ['b', 2, lookupOfNumbers],
    ])
    expect(calls[0]?.[2]).toBe(lookupOfNumbers)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const mappedObject = mapKeys(object, toUpperRecorded)
    expect(mappedObject).toEqual({ A: 1, B: 2 })
    expect(Object.getPrototypeOf(mappedObject)).toBe(Object.prototype)
    expect(object).toEqual({ a: 1, b: 2 })
    expect(calls).toEqual([
      ['a', 1, object],
      ['b', 2, object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should refuse a collection it has no form for', () => {
    const loose = mapKeys as (collection: object, mapper: () => unknown) => unknown
    expect(() => {
      return loose([1], () => {
        return 'a'
      })
    }).toThrow(TypeError)
    expect(() => {
      return loose(new Set([1]), () => {
        return 'a'
      })
    }).toThrow(TypeError)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = mapKeys(object, (key) => {
      return key
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should let a later entry win over an earlier one of the same new key', () => {
    const toSame = () => {
      return 'x'
    }
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect([...mapKeys(map, toSame)]).toEqual([['x', 2]])
    expect(mapKeys({ a: 1, b: 2 }, toSame)).toEqual({ x: 2 })
  })

  it('should give a __proto__ key that the mapper makes as an own key', () => {
    const result = mapKeys({ a: 1 }, () => {
      return '__proto__'
    })
    expect(Object.keys(result)).toEqual(['__proto__'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = mapKeys(numbered, (key, value) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value
    })
    expect(result).toEqual({ one: 'one', two: 'two' })
    expectTypeOf(result).toEqualTypeOf<Record<string, string>>()
  })

  it('should not say that each key the mapper may give is there', () => {
    const result = mapKeys({ a: 1 }, (key) => {
      return key === 'a' ? 'x' : 'y'
    })
    expect(result).toEqual({ x: 1 })
    expect(result.y).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ x?: number; y?: number }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(mapKeys(lookup, upper)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(mapKeys(readonlyLookup, toNumber)).toEqualTypeOf<Map<number, number>>()
        expectTypeOf(mapKeys(ages, upper)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(mapKeys(record, upper)).toEqualTypeOf<Record<string, number | string>>()
        expectTypeOf(mapKeys(user, toUpperKey)).toEqualTypeOf<{ A?: number | string; B?: number | string }>()
      })
    })

    it('should take a number or a symbol as a key of an object', () => {
      typeOnly(() => {
        expectTypeOf(mapKeys(record, toNumber)).toEqualTypeOf<Record<number, number | string>>()
        expectTypeOf(mapKeys(record, toSymbol)).toEqualTypeOf<Record<symbol, number | string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapKeys(lookup, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return key
        })
        mapKeys(record, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return key
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(mapKeys(anything, upper)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable is not a Map or an object
        mapKeys(iterable, upper)
        // @ts-expect-error a generator is not a Map or an object
        mapKeys(generate(), upper)
        // @ts-expect-error a Promise is to be awaited first
        mapKeys(later, upper)
        // @ts-expect-error an AsyncIterable is no plain object
        mapKeys(stream, upper)
        // @ts-expect-error a string is not a Map or an object
        mapKeys('ab', upper)
        // @ts-expect-error a typed array is not a Map or an object
        mapKeys(new Uint8Array(2), upper)
        // @ts-expect-error an array has no keys to map
        mapKeys(numbers, upper)
        // @ts-expect-error a Set has no keys to map
        mapKeys(set, upper)
        // @ts-expect-error a sync form takes no options
        mapKeys(lookup, upper, { concurrency: 2 })
      })
    })
  })
})
