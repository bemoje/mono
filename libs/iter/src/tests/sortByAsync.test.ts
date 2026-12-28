import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortByAsync } from '../sortByAsync'
import { sort } from '../sort'
import { sortBy } from '../sortBy'
import { sortIterableByAsync } from '../core/sortIterableByAsync'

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
declare const giveNumber: () => number
declare const giveNumberLater: () => Promise<number>
declare const giveTextLater: () => Promise<string>
declare const giveBigintLater: () => Promise<bigint>
declare const giveDateLater: () => Promise<Date>
declare const giveBoolean: () => boolean
declare const giveBooleanLater: () => Promise<boolean>
declare const giveNothing: () => undefined
declare const giveObject: () => object

function* generate() {
  yield 1
}

describe(sortByAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await sortByAsync(['ccc', 'a', 'bb'], async (value) => {
            return value.length
          }),
          ['a', 'bb', 'ccc'],
          'an array'
        )
        assert.deepStrictEqual(
          await sortByAsync(
            new Map([
              ['x', 'bb'],
              ['y', 'a'],
            ]),
            async (value) => {
              return value.length
            }
          ),
          new Map([
            ['y', 'a'],
            ['x', 'bb'],
          ]),
          'a Map'
        )
        assert.deepStrictEqual(
          await sortByAsync(new Set(['bb', 'a']), async (value) => {
            return value.length
          }),
          new Set(['a', 'bb']),
          'a Set'
        )
        assert.deepStrictEqual(
          Object.keys(
            await sortByAsync({ x: 'bb', y: 'a' }, async (value) => {
              return value.length
            })
          ),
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
    const sorted = await sortByAsync(array, byLength)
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
    const sortedMap = await sortByAsync(map, byLength)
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
    const sortedSet = await sortByAsync(set, byLength)
    expect(sortedSet).toBeInstanceOf(Set)
    expect([...sortedSet]).toEqual(['a', 'bb'])
    expect(calls).toEqual([
      ['bb', 'bb', set],
      ['a', 'a', set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { x: 'bb', y: 'a' }
    const sortedObject = await sortByAsync(object, byLength)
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
      return 1
    }
    const options = { concurrency: 0 }
    await expect(sortByAsync([1], rank, options)).rejects.toThrow(RangeError)
    await expect(sortByAsync(new Map([['a', 1]]), rank, options)).rejects.toThrow(RangeError)
    await expect(sortByAsync(new Set([1]), rank, options)).rejects.toThrow(RangeError)
    await expect(sortByAsync({ a: 1 }, rank, options)).rejects.toThrow(RangeError)
  })

  it('should agree with sortBy and sort on a sparse array, calling no selector for a hole', async () => {
    const sparse: number[] = []
    sparse[1] = 3
    sparse[3] = 1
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
    expect(sorted).toEqual([1, 3, undefined, undefined])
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
    expect(await sortByAsync([10, 9, 100], itself)).toEqual([10, 100, 9])
    expect(await sortByAsync([10, 9, 100], itself, largestFirst)).toEqual([100, 10, 9])
    expect([...(await sortByAsync(map, itself, largestFirst)).keys()]).toEqual(['c', 'a', 'b'])
    expect([...(await sortByAsync(new Set([10, 9, 100]), itself, largestFirst))]).toEqual([100, 10, 9])
    expect(Object.keys(await sortByAsync({ a: 10, b: 9, c: 100 }, itself, largestFirst))).toEqual(['c', 'a', 'b'])
    expect(await sortByAsync.iterable(new Set([10, 9, 100]), itself, largestFirst)).toEqual([100, 10, 9])
  })

  it('should carry its form for other iterables', () => {
    expect(sortByAsync.iterable).toBe(sortIterableByAsync)
  })

  it('should keep an own __proto__ key of an object as an own key', async () => {
    const object = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = await sortByAsync(object, async (value) => {
      return value
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', async () => {
    const result = await sortByAsync({ b: 1, 2: 9, 1: 5, a: 0 }, async (value) => {
      return value
    })
    expect(Object.keys(result)).toEqual(['1', '2', 'a', 'b'])
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync(numbers, giveNumber)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(readonlyNumbers, giveNumberLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync([1, 2, 3] as const, giveNumber)).toEqualTypeOf<Promise<(1 | 2 | 3)[]>>()
        expectTypeOf(sortByAsync(map, giveNumber)).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(sortByAsync(readonlyMap, giveNumber)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(sortByAsync(ages, giveNumber)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(sortByAsync(set, giveNumber)).toEqualTypeOf<Promise<Set<number | string>>>()
        expectTypeOf(sortByAsync(readonlySet, giveNumber)).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(sortByAsync(record, giveNumber)).toEqualTypeOf<Promise<{ a: number; b: string }>>()
        expectTypeOf(sortByAsync(user, giveNumber)).toEqualTypeOf<Promise<User>>()
      })
    })

    it('should take a rank of a number, a string, a bigint or a Date, awaited or not', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync(numbers, giveTextLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(numbers, giveBigintLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(numbers, giveDateLater)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortByAsync(numbers, giveNumber, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortByAsync(map, giveNumber, {})).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(sortByAsync(set, giveNumber, { concurrency: 1 })).toEqualTypeOf<
          Promise<Set<number | string>>
        >()
        expectTypeOf(sortByAsync(record, giveNumber, { concurrency: 1 })).toEqualTypeOf<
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
          return 0
        })
        void sortByAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return 0
        })
        void sortByAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return 0
        })
        void sortByAsync(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void sortByAsync(iterable, giveNumber)
        // @ts-expect-error a generator has its own function
        void sortByAsync(generate(), giveNumber)
        // @ts-expect-error a string has its own function
        void sortByAsync('ab', giveNumber)
        // @ts-expect-error a typed array has its own function
        void sortByAsync(new Uint8Array(2), giveNumber)
        // @ts-expect-error an object has no string to be ordered by
        void sortByAsync(numbers, giveObject)
        // @ts-expect-error concurrency is a number
        void sortByAsync(numbers, giveNumber, { concurrency: '2' })
        // @ts-expect-error no such option
        void sortByAsync(numbers, giveNumber, { limit: 2 })
      })
    })

    it('should take a rank of anything that has a string, and the method that fits it', () => {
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
