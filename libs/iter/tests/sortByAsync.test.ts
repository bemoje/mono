import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortByAsync } from '../src/sortByAsync'
import { sort } from '../src/sort'
import { sortBy } from '../src/sortBy'
import { sortIterableByAsync } from '../src/core/sortIterableByAsync'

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
declare const giveNumber: () => number
declare const giveText: () => string
declare const giveMaybeNumber: () => Promise<number | undefined>
declare const giveMaybeText: () => Promise<string | undefined>
declare const giveNumberLater: () => Promise<number>
declare const giveTextLater: () => Promise<string>
declare const giveBigintLater: () => Promise<bigint>
declare const giveDateLater: () => Promise<Date>
declare const giveBoolean: () => boolean
declare const giveBooleanLater: () => Promise<boolean>
declare const giveNothing: () => undefined
declare const giveObject: () => object

const lengthOf = async (text: string) => {
  return text.length
}

function* generate() {
  yield 1
}

describe(sortByAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await sortByAsync(['ccc', 'a', 'bb'], lengthOf, { numeric: true }),
          ['a', 'bb', 'ccc'],
          'an array'
        )
        assert.deepStrictEqual(
          await sortByAsync(
            new Map([
              ['x', 'bb'],
              ['y', 'a'],
            ]),
            lengthOf,
            { numeric: true }
          ),
          new Map([
            ['y', 'a'],
            ['x', 'bb'],
          ]),
          'a Map'
        )
        assert.deepStrictEqual(
          await sortByAsync(new Set(['bb', 'a']), lengthOf, { numeric: true }),
          new Set(['a', 'bb']),
          'a Set'
        )
        assert.deepStrictEqual(
          Object.keys(await sortByAsync({ x: 'bb', y: 'a' }, lengthOf, { numeric: true })),
          ['y', 'x'],
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const byLength = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve((args[0] as string).length)
    }

    const array = ['ccc', 'a', 'bb']
    const sorted = await sortByAsync(array, byLength, { numeric: true })
    expect(Array.isArray(sorted)).toBe(true)
    expect(sorted).toEqual(['a', 'bb', 'ccc'])
    expect(sorted).not.toBe(array)
    expect(array).toEqual(['ccc', 'a', 'bb'])
    expect(calls).toEqual([
      ['ccc', 0, array],
      ['a', 1, array],
      ['bb', 2, array],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['x', 'bb'],
      ['y', 'a'],
    ])
    const sortedMap = await sortByAsync(map, byLength, { numeric: true })
    expect(sortedMap).toBeInstanceOf(Map)
    expect([...sortedMap]).toEqual([
      ['y', 'a'],
      ['x', 'bb'],
    ])
    expect(calls).toEqual([
      ['bb', 'x', map],
      ['a', 'y', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set(['bb', 'a'])
    const sortedSet = await sortByAsync(set, byLength, { numeric: true })
    expect(sortedSet).toBeInstanceOf(Set)
    expect([...sortedSet]).toEqual(['a', 'bb'])
    expect(calls).toEqual([
      ['bb', 'bb', set],
      ['a', 'a', set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { x: 'bb', y: 'a' }
    const sortedObject = await sortByAsync(object, byLength, { numeric: true })
    expect(Object.keys(sortedObject)).toEqual(['y', 'x'])
    expect(sortedObject).toEqual({ x: 'bb', y: 'a' })
    expect(Object.getPrototypeOf(sortedObject)).toBe(Object.prototype)
    expect(Object.keys(object)).toEqual(['x', 'y'])
    expect(calls).toEqual([
      ['bb', 'x', object],
      ['a', 'y', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const rank = () => {
      return ''
    }
    const options = { concurrency: 0 }
    await expect(sortByAsync([1], rank, options)).rejects.toThrow(RangeError)
    await expect(sortByAsync(new Map([['a', 1]]), rank, options)).rejects.toThrow(RangeError)
    await expect(sortByAsync(new Set([1]), rank, options)).rejects.toThrow(RangeError)
    await expect(sortByAsync({ a: 1 }, rank, options)).rejects.toThrow(RangeError)
  })

  it('should agree with sortBy and sort on a sparse array, calling no selector for a hole', async () => {
    const sparse: string[] = []
    sparse[1] = 'c'
    sparse[3] = 'a'
    sparse.length = 4
    const syncCalls: number[] = []
    const asyncCalls: number[] = []
    const sorted = sortBy(sparse, (value, index) => {
      syncCalls.push(index)
      return value
    })
    const sortedAsync = await sortByAsync(sparse, async (value, index) => {
      asyncCalls.push(index)
      return value
    })
    expect(syncCalls).toEqual([1, 3])
    expect(asyncCalls).toEqual([1, 3])
    expect(sorted).toEqual(['a', 'c', undefined, undefined])
    expect(sortedAsync).toEqual(sorted)
    expect(sort(sparse)).toEqual(sorted)
    expect(Object.keys(sortedAsync)).toHaveLength(4)
  })
  it('should compare the ranks as the options say, for each kind of collection', async () => {
    const itself = async <T>(value: T) => {
      return value
    }
    const largestFirst = { numeric: true, descending: true } as const
    const map = new Map([
      ['a', 10],
      ['b', 9],
      ['c', 100],
    ])
    expect(await sortByAsync(['10', '9', '100'], itself)).toEqual(['10', '100', '9'])
    expect(await sortByAsync([10, 9, 100], itself, largestFirst)).toEqual([100, 10, 9])
    expect([...(await sortByAsync(map, itself, largestFirst)).keys()]).toEqual(['c', 'a', 'b'])
    expect([...(await sortByAsync(new Set([10, 9, 100]), itself, largestFirst))]).toEqual([100, 10, 9])
    expect(Object.keys(await sortByAsync({ a: 10, b: 9, c: 100 }, itself, largestFirst))).toEqual(['c', 'a', 'b'])
    expect(await sortByAsync.iterable(new Set([10, 9, 100]), itself, largestFirst)).toEqual([100, 10, 9])
  })

  it('should sort what an array held at the call, whatever changes in it meanwhile', async () => {
    const array = [3, 1, 2]
    const calls: unknown[][] = []
    const byValue = async (...args: [number, number, readonly number[]]) => {
      calls.push(args)
      return args[0]
    }
    const result = sortByAsync(array, byValue, { numeric: true })
    array.shift()
    expect(await result).toEqual([1, 2, 3])
    expect(calls[0]?.[2]).toBe(array)
  })

  it('should carry its form for other iterables', () => {
    expect(sortByAsync.iterable).toBe(sortIterableByAsync)
  })

  it('should keep an own __proto__ key of an object as an own key', async () => {
    const object = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = await sortByAsync(object, async (value) => {
      return String(value)
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', async () => {
    const result = await sortByAsync({ b: 1, 2: 9, 1: 5, a: 0 }, async (value) => {
      return String(value)
    })
    expect(Object.keys(result)).toEqual(['1', '2', 'a', 'b'])
  })

  it('should take a number key as its string, with its value', async () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = await sortByAsync(numbered, async (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return key
    })
    expect(result).toEqual(numbered)
    expectTypeOf(result).toEqualTypeOf<{ 1: string; 2: string }>()
  })

  it('should leave the symbol keys of an object out, also in the type', async () => {
    const marked = { b: 'x', a: 'x', [Symbol.toStringTag]: 'Marked' }
    const result = await sortByAsync(marked, String)
    expect(Object.getOwnPropertySymbols(result)).toEqual([])
    expect(result).toEqual({ b: 'x', a: 'x' })
    expectTypeOf(result).toEqualTypeOf<{ b: string; a: string }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync(numbers, giveText)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(readonlyNumbers, giveTextLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync([1, 2, 3] as const, giveText)).toEqualTypeOf<Promise<(1 | 2 | 3)[]>>()
        expectTypeOf(sortByAsync(map, giveText)).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(sortByAsync(readonlyMap, giveText)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(sortByAsync(ages, giveText)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(sortByAsync(set, giveText)).toEqualTypeOf<Promise<Set<number | string>>>()
        expectTypeOf(sortByAsync(readonlySet, giveText)).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(sortByAsync(record, giveText)).toEqualTypeOf<Promise<{ a: number; b: string }>>()
        expectTypeOf(sortByAsync(user, giveText)).toEqualTypeOf<Promise<User>>()
      })
    })

    it('should need a method for a number, a bigint and a Date, awaited or not', () => {
      typeOnly(() => {
        // @ts-expect-error a number needs numeric
        void sortByAsync(numbers, giveNumber)
        // @ts-expect-error a number needs numeric, also with other options
        void sortByAsync(map, giveNumberLater, { concurrency: 2, descending: true })
        // @ts-expect-error a bigint needs numeric
        void sortByAsync(set, giveBigintLater)
        // @ts-expect-error a Date needs numeric
        void sortByAsync(record, giveDateLater)
        // @ts-expect-error a number needs numeric for the form for other iterables too
        void sortByAsync.iterable(numbers, giveNumber)
        expectTypeOf(sortByAsync(numbers, giveBigintLater, { numeric: true })).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync(numbers, giveText, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(map, giveText, {})).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(sortByAsync(set, giveText, { concurrency: 1 })).toEqualTypeOf<Promise<Set<number | string>>>()
        expectTypeOf(sortByAsync(record, giveText, { concurrency: 1 })).toEqualTypeOf<
          Promise<{ a: number; b: string }>
        >()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void sortByAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return ''
        })
        void sortByAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return ''
        })
        void sortByAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return ''
        })
        void sortByAsync(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return ''
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync(anything, giveText)).toEqualTypeOf<Promise<any>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void sortByAsync(iterable, giveText)
        // @ts-expect-error a generator has its own function
        void sortByAsync(generate(), giveText)
        // @ts-expect-error a Promise is to be awaited first
        void sortByAsync(later, giveText)
        // @ts-expect-error an AsyncIterable is no plain object
        void sortByAsync(stream, giveText)
        // @ts-expect-error a string has its own function
        void sortByAsync('ab', giveText)
        // @ts-expect-error a typed array has its own function
        void sortByAsync(new Uint8Array(2), giveText)
        // @ts-expect-error an object has no string to be ordered by
        void sortByAsync(numbers, giveObject)
        // @ts-expect-error concurrency is a number
        void sortByAsync(numbers, giveText, { concurrency: '2' })
        // @ts-expect-error no such option
        void sortByAsync(numbers, giveText, { limit: 2 })
      })
    })

    it('should take a rank whose string orders it, or undefined, and the method that fits it', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync(numbers, giveBoolean)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(numbers, giveBooleanLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(numbers, giveNothing)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(numbers, giveNumberLater, { numeric: true })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(map, giveDateLater, { numeric: true, descending: true })).toEqualTypeOf<
          Promise<Map<string, number | string>>
        >()
        expectTypeOf(sortByAsync(set, giveTextLater, { natural: true, concurrency: 2 })).toEqualTypeOf<
          Promise<Set<number | string>>
        >()
        expectTypeOf(sortByAsync(record, giveTextLater, { locale: 'da' })).toEqualTypeOf<
          Promise<{ a: number; b: string }>
        >()
        expectTypeOf(sortByAsync(numbers, giveMaybeNumber, { numeric: true })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(numbers, giveMaybeText, { natural: true })).toEqualTypeOf<Promise<number[]>>()
        // @ts-expect-error numeric is for a number, a bigint or a Date
        void sortByAsync(numbers, giveTextLater, { numeric: true })
        // @ts-expect-error natural is for a string
        void sortByAsync(set, giveNumber, { natural: true })
        // @ts-expect-error the ranks are compared as numeric or as natural, not both
        void sortByAsync(map, giveTextLater, { numeric: true, natural: true })
      })
    })

    it('should carry the type of its form', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync.iterable).toEqualTypeOf<typeof sortIterableByAsync>()
      })
    })
  })
})
