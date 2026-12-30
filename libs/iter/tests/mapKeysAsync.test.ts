import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapKeysAsync } from '../src/mapKeysAsync'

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
declare const upperLater: (key: string) => Promise<string>
declare const toNumber: (key: string) => number
declare const toSymbol: (key: string) => symbol
declare const toUpperKey: (key: string) => 'A' | 'B'

function* generate() {
  yield 1
}

describe(mapKeysAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapKeysAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (key) => {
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
          await mapKeysAsync({ a: 1, b: 2 }, async (key) => {
            return key.toUpperCase()
          }),
          { A: 1, B: 2 },
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const toUpperRecorded = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve(String(args[0]).toUpperCase())
    }

    const lookupOfNumbers = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const mappedMap = await mapKeysAsync(lookupOfNumbers, toUpperRecorded)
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
    const mappedObject = await mapKeysAsync(object, toUpperRecorded)
    expect(mappedObject).toEqual({ A: 1, B: 2 })
    expect(Object.getPrototypeOf(mappedObject)).toBe(Object.prototype)
    expect(object).toEqual({ a: 1, b: 2 })
    expect(calls).toEqual([
      ['a', 1, object],
      ['b', 2, object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const same = (key: unknown) => {
      return String(key)
    }
    const options = { concurrency: 0 }
    await expect(mapKeysAsync(new Map([['a', 1]]), same, options)).rejects.toThrow(RangeError)
    await expect(mapKeysAsync({ a: 1 }, same, options)).rejects.toThrow(RangeError)
  })

  it('should refuse a collection it has no form for', async () => {
    const loose = mapKeysAsync as (collection: object, mapper: () => unknown) => Promise<unknown>
    await expect(
      loose([1], () => {
        return 'a'
      })
    ).rejects.toThrow(TypeError)
    await expect(
      loose(new Set([1]), () => {
        return 'a'
      })
    ).rejects.toThrow(TypeError)
  })

  it('should keep an own __proto__ key of an object as an own key', async () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = await mapKeysAsync(object, async (key) => {
      return key
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should start no mapper after one that throws synchronously', async () => {
    const seen: string[] = []
    const refuse = (key: string): string => {
      seen.push(key)
      throw new Error('refused')
    }
    await expect(mapKeysAsync({ a: 1, b: 2 }, refuse)).rejects.toThrow('refused')
    expect(seen).toEqual(['a'])
  })

  it('should let a later entry win over an earlier one of the same new key', async () => {
    const toSame = () => {
      return 'x'
    }
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect([...(await mapKeysAsync(map, toSame))]).toEqual([['x', 2]])
    expect(await mapKeysAsync({ a: 1, b: 2 }, toSame)).toEqual({ x: 2 })
  })

  it('should give a __proto__ key that the mapper makes as an own key', async () => {
    const result = await mapKeysAsync({ a: 1 }, () => {
      return '__proto__'
    })
    expect(Object.keys(result)).toEqual(['__proto__'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should take a number key as its string, with its value', async () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = await mapKeysAsync(numbered, async (key, value) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value
    })
    expect(result).toEqual({ one: 'one', two: 'two' })
    expectTypeOf(result).toEqualTypeOf<Record<string, string>>()
  })

  it('should take a mapper that gives a promise or a plain value', async () => {
    const mapper = (key: string) => {
      return key > 'a' ? Promise.resolve(key.toUpperCase()) : key.length
    }
    const mappedMap = await mapKeysAsync(new Map([['b', 2]]), mapper)
    expect(mappedMap).toEqual(new Map([['B', 2]]))
    expectTypeOf(mappedMap).toEqualTypeOf<Map<string | number, number>>()
    const mappedObject = await mapKeysAsync({ a: true, b: false }, mapper)
    expect(mappedObject).toEqual({ 1: true, B: false })
    expectTypeOf(mappedObject).toEqualTypeOf<Record<string | number, boolean>>()
  })

  it('should not say that each key the mapper may give is there', async () => {
    const result = await mapKeysAsync({ a: 1 }, async (key) => {
      return key === 'a' ? 'x' : 'y'
    })
    expect(result).toEqual({ x: 1 })
    expect(result.y).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ x?: number; y?: number }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(mapKeysAsync(lookup, upper)).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(mapKeysAsync(readonlyLookup, upperLater)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(mapKeysAsync(readonlyLookup, toNumber)).toEqualTypeOf<Promise<Map<number, number>>>()
        expectTypeOf(mapKeysAsync(ages, upper)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(mapKeysAsync(record, upperLater)).toEqualTypeOf<Promise<Record<string, number | string>>>()
        expectTypeOf(mapKeysAsync(user, toUpperKey)).toEqualTypeOf<
          Promise<{ A?: number | string; B?: number | string }>
        >()
      })
    })

    it('should take a number or a symbol as a key of an object', () => {
      typeOnly(() => {
        expectTypeOf(mapKeysAsync(record, toNumber)).toEqualTypeOf<Promise<Record<number, number | string>>>()
        expectTypeOf(mapKeysAsync(record, toSymbol)).toEqualTypeOf<Promise<Record<symbol, number | string>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapKeysAsync(lookup, upper, { concurrency: 2 })).toEqualTypeOf<
          Promise<Map<string, number | string>>
        >()
        expectTypeOf(mapKeysAsync(record, upper, {})).toEqualTypeOf<Promise<Record<string, number | string>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void mapKeysAsync(lookup, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return key
        })
        void mapKeysAsync(record, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return key
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(mapKeysAsync(anything, upper)).toEqualTypeOf<Promise<any>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable is not a Map or an object
        void mapKeysAsync(iterable, upper)
        // @ts-expect-error a generator is not a Map or an object
        void mapKeysAsync(generate(), upper)
        // @ts-expect-error a Promise is to be awaited first
        void mapKeysAsync(later, upper)
        // @ts-expect-error an AsyncIterable is no plain object
        void mapKeysAsync(stream, upper)
        // @ts-expect-error a string is not a Map or an object
        void mapKeysAsync('ab', upper)
        // @ts-expect-error a typed array is not a Map or an object
        void mapKeysAsync(new Uint8Array(2), upper)
        // @ts-expect-error an array has no keys to map
        void mapKeysAsync(numbers, upper)
        // @ts-expect-error a Set has no keys to map
        void mapKeysAsync(set, upper)
        // @ts-expect-error concurrency is a number
        void mapKeysAsync(lookup, upper, { concurrency: '2' })
        // @ts-expect-error no such option
        void mapKeysAsync(lookup, upper, { limit: 2 })
      })
    })
  })
})
