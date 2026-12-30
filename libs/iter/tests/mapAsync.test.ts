import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { map } from '../src/map'
import { mapAsync } from '../src/mapAsync'
import { mapIterableAsync } from '../src/core/mapIterableAsync'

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

describe(mapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapAsync([1, 2, 3], async (value) => {
            return value * 2
          }),
          [2, 4, 6],
          'an array'
        )
        assert.deepStrictEqual(
          await mapAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (value) => {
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
          await mapAsync(new Set([1, 2, 3]), async (value) => {
            return value * 2
          }),
          new Set([2, 4, 6]),
          'a Set'
        )
        assert.deepStrictEqual(
          await mapAsync({ a: 1, b: 2 }, async (value) => {
            return value * 2
          }),
          { a: 2, b: 4 },
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const toTextRecorded = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve(String(args[0]))
    }

    const array = [1, 2, 3]
    const mapped = await mapAsync(array, toTextRecorded)
    expect(Array.isArray(mapped)).toBe(true)
    expect(mapped).toEqual(['1', '2', '3'])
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
    const mappedMap = await mapAsync(lookupOfNumbers, toTextRecorded)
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
    const mappedSet = await mapAsync(setOfNumbers, toTextRecorded)
    expect(mappedSet).toBeInstanceOf(Set)
    expect([...mappedSet]).toEqual(['1', '2'])
    expect(calls).toEqual([
      [1, 1, setOfNumbers],
      [2, 2, setOfNumbers],
    ])
    expect(calls[0]?.[2]).toBe(setOfNumbers)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const mappedObject = await mapAsync(object, toTextRecorded)
    expect(mappedObject).toEqual({ a: '1', b: '2' })
    expect(Object.getPrototypeOf(mappedObject)).toBe(Object.prototype)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should keep an own __proto__ key of an object as an own key', async () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const mapped = await mapAsync(object, (value) => {
      return value * 2
    })
    expect(Object.keys(mapped)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(mapped)).toBe(Object.prototype)
  })

  it('should hand the options on to each form', async () => {
    const same = (value: unknown) => {
      return value
    }
    const options = { concurrency: 0 }
    await expect(mapAsync([1], same, options)).rejects.toThrow(RangeError)
    await expect(mapAsync(new Map([['a', 1]]), same, options)).rejects.toThrow(RangeError)
    await expect(mapAsync(new Set([1]), same, options)).rejects.toThrow(RangeError)
    await expect(mapAsync({ a: 1 }, same, options)).rejects.toThrow(RangeError)
  })

  it('should agree with map on a sparse array', async () => {
    const sparse: number[] = []
    sparse[1] = 1
    sparse.length = 3
    const syncCalls: number[] = []
    const asyncCalls: number[] = []
    const mapped = map(sparse, (value, index) => {
      syncCalls.push(index)
      return value * 2
    })
    const mappedAsync = await mapAsync(sparse, async (value, index) => {
      asyncCalls.push(index)
      return value * 2
    })
    expect(asyncCalls).toEqual(syncCalls)
    expect(mappedAsync).toEqual(mapped)
    expect(mappedAsync).toHaveLength(mapped.length)
  })

  it('should map what an array held at the call, whatever changes in it meanwhile', async () => {
    for (const options of [undefined, { concurrency: 1 }]) {
      const array = [1, 2, 3]
      const result = mapAsync(
        array,
        async (value) => {
          return value * 10
        },
        options
      )
      array.shift()
      expect(await result).toEqual([10, 20, 30])
    }
  })

  it('should map one value of an iterable at a time, as it is asked for', async () => {
    let started = 0
    const mapped = mapAsync.iterable([1, 2, 3], async (value) => {
      started++
      return value * 10
    })
    expect(started).toBe(0)
    expect((await mapped.next()).value).toBe(10)
    expect(started).toBe(1)
  })

  it('should hand over a promise that an iterable gives as it is', async () => {
    const mapped = mapAsync.iterable([Promise.resolve(1)], (promise) => {
      expectTypeOf(promise).toEqualTypeOf<Promise<number>>()
      return promise.then((value) => {
        return value + 1
      })
    })
    expect(await Array.fromAsync(mapped)).toEqual([2])
  })

  it('should carry its form for other iterables', () => {
    expect(mapAsync.iterable).toBe(mapIterableAsync)
  })

  it('should make values of a Set that map to the same one a single value', async () => {
    const result = await mapAsync(new Set([1, 2, 3]), (value) => {
      return value % 2
    })
    expect([...result]).toEqual([1, 0])
  })

  it('should start no mapper after one that throws synchronously, for each kind', async () => {
    const seen: number[] = []
    const refuse = (value: number): number => {
      seen.push(value)
      throw new Error('refused')
    }
    await expect(mapAsync([1, 2], refuse)).rejects.toThrow('refused')
    await expect(mapAsync(new Set([1, 2]), refuse)).rejects.toThrow('refused')
    await expect(mapAsync({ a: 1, b: 2 }, refuse)).rejects.toThrow('refused')
    const byName = new Map([
      ['a', 1],
      ['b', 2],
    ])
    await expect(mapAsync(byName, refuse)).rejects.toThrow('refused')
    expect(seen).toEqual([1, 1, 1, 1])
  })

  it('should take a number key as its string, with its value', async () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = await mapAsync(numbered, async (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.length
    })
    expect(result).toEqual({ 1: 3, 2: 3 })
    expectTypeOf(result).toEqualTypeOf<{ 1: number; 2: number }>()
  })

  it('should keep an optional key of an object optional, and leave out a symbol key', async () => {
    const symbol = Symbol('s')
    const options: { a?: number; readonly b: string; [symbol]: number } = { b: 'x', [symbol]: 1 }
    const result = await mapAsync(options, (value) => {
      return value !== undefined
    })
    expect(result).toEqual({ b: true })
    expect(result.a).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ a?: boolean; b: boolean }>()
  })

  it('should take a mapper that gives a promise or a plain value', async () => {
    const mapper = (value: number) => {
      return value > 1 ? Promise.resolve(`${value}`) : value
    }
    const mapped = await mapAsync([1, 2], mapper)
    expect(mapped).toEqual([1, '2'])
    expectTypeOf(mapped).toEqualTypeOf<(string | number)[]>()
    const mappedMap = await mapAsync(new Map([['a', 2]]), mapper)
    expect(mappedMap.get('a')).toBe('2')
    expectTypeOf(mappedMap).toEqualTypeOf<Map<string, string | number>>()
    const mappedSet = await mapAsync(new Set([1, 2]), mapper)
    expect(mappedSet).toEqual(new Set([1, '2']))
    expectTypeOf(mappedSet).toEqualTypeOf<Set<string | number>>()
    const mappedObject = await mapAsync({ a: 2 }, mapper)
    expect(mappedObject).toEqual({ a: '2' })
    expectTypeOf(mappedObject).toEqualTypeOf<{ a: string | number }>()
    const mappedIterable = await Array.fromAsync(mapAsync.iterable([1, 2], mapper))
    expect(mappedIterable).toEqual([1, '2'])
    expectTypeOf(mappedIterable).toEqualTypeOf<(string | number)[]>()
  })

  it('should take in place a mapper that gives a promise or a plain value', () => {
    typeOnly(() => {
      expectTypeOf(
        mapAsync(numbers, (value) => {
          return value > 1 ? Promise.resolve(toText()) : value
        })
      ).toEqualTypeOf<Promise<(string | number)[]>>()
    })
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(mapAsync(numbers, stringify)).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(mapAsync(readonlyNumbers, isBigLater)).toEqualTypeOf<Promise<boolean[]>>()
        expectTypeOf(mapAsync([1, 2, 3] as const, identity)).toEqualTypeOf<Promise<(1 | 2 | 3)[]>>()
        expectTypeOf(mapAsync(lookup, stringify)).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapAsync(readonlyLookup, stringify)).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapAsync(ages, stringifyLater)).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapAsync(set, stringify)).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(mapAsync(readonlySet, stringify)).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(mapAsync(record, stringify)).toEqualTypeOf<Promise<{ a: string; b: string }>>()
        expectTypeOf(mapAsync(user, stringifyLater)).toEqualTypeOf<Promise<{ name: string; age: string }>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapAsync(numbers, toText, { concurrency: 2 })).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(mapAsync(lookup, toText, {})).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapAsync(set, toText, { concurrency: 1 })).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(mapAsync(record, toText, { concurrency: 1 })).toEqualTypeOf<
          Promise<{ a: string; b: string }>
        >()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void mapAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return value
        })
        void mapAsync(lookup, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return value
        })
        void mapAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return value
        })
        void mapAsync(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return value
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(mapAsync(anything, toText)).toEqualTypeOf<Promise<any>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void mapAsync(iterable, toText)
        // @ts-expect-error a generator has its own function
        void mapAsync(generate(), toText)
        // @ts-expect-error a Promise is to be awaited first
        void mapAsync(later, toText)
        // @ts-expect-error an AsyncIterable is no plain object
        void mapAsync(stream, toText)
        // @ts-expect-error a string has its own function
        void mapAsync('ab', toText)
        // @ts-expect-error a typed array has its own function
        void mapAsync(new Uint8Array(2), toText)
        // @ts-expect-error concurrency is a number
        void mapAsync(numbers, toText, { concurrency: '2' })
        // @ts-expect-error no such option
        void mapAsync(numbers, toText, { limit: 2 })
      })
    })

    it('should carry the type of its form', () => {
      typeOnly(() => {
        expectTypeOf(mapAsync.iterable).toEqualTypeOf<typeof mapIterableAsync>()
      })
    })
  })
})
