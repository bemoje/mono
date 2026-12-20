import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortAsyncIterableBy } from '../core/sortAsyncIterableBy'
import { sortBy } from '../sortBy'
import { sortIterableBy } from '../core/sortIterableBy'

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
declare const giveText: () => string
declare const giveBigint: () => bigint
declare const giveDate: () => Date
declare const giveBoolean: () => boolean
declare const giveNothing: () => undefined
declare const giveObject: () => object
declare const giveNumberLater: () => Promise<number>

function* generate() {
  yield 1
}

describe(sortBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sortBy(['ccc', 'a', 'bb'], (value) => {
          return value.length
        }),
        ['a', 'bb', 'ccc'],
        'an array'
      )
      assert.deepStrictEqual(
        sortBy(
          new Map([
            ['x', 'bb'],
            ['y', 'a'],
          ]),
          (value) => {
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
        sortBy(new Set(['bb', 'a']), (value) => {
          return value.length
        }),
        new Set(['a', 'bb']),
        'a Set'
      )
      assert.deepStrictEqual(
        Object.keys(
          sortBy({ x: 'bb', y: 'a' }, (value) => {
            return value.length
          })
        ),
        ['y', 'x'],
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const byLength = (...args: unknown[]) => {
      calls.push(args)
      return (args[0] as string).length
    }

    const array = ['ccc', 'a', 'bb']
    const sorted = sortBy(array, byLength)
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
    const sortedMap = sortBy(map, byLength)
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
    const sortedSet = sortBy(set, byLength)
    expect(sortedSet).toBeInstanceOf(Set)
    expect([...sortedSet]).toEqual(['a', 'bb'])
    expect(calls).toEqual([
      ['bb', 'bb', set],
      ['a', 'a', set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { x: 'bb', y: 'a' }
    const sortedObject = sortBy(object, byLength)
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

  it('should carry its forms for other iterables', () => {
    expect(sortBy.iterable).toBe(sortIterableBy)
    expect(sortBy.asyncIterable).toBe(sortAsyncIterableBy)
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(numbers, giveNumber)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(readonlyNumbers, giveNumber)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy([1, 2, 3] as const, giveNumber)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(sortBy(map, giveNumber)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sortBy(readonlyMap, giveNumber)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortBy(ages, giveNumber)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortBy(set, giveNumber)).toEqualTypeOf<Set<number | string>>()
        expectTypeOf(sortBy(readonlySet, giveNumber)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortBy(record, giveNumber)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortBy(user, giveNumber)).toEqualTypeOf<User>()
      })
    })

    it('should take a rank of a number, a string, a bigint or a Date', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(numbers, giveText)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(numbers, giveBigint)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(numbers, giveDate)).toEqualTypeOf<number[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortBy(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return 0
        })
        sortBy(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return 0
        })
        sortBy(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return 0
        })
        sortBy(record, (value, key, container) => {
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
        sortBy(iterable, giveNumber)
        // @ts-expect-error a generator has its own function
        sortBy(generate(), giveNumber)
        // @ts-expect-error a string has its own function
        sortBy('ab', giveNumber)
        // @ts-expect-error a typed array has its own function
        sortBy(new Uint8Array(2), giveNumber)
        // @ts-expect-error a rank is no boolean
        sortBy(numbers, giveBoolean)
        // @ts-expect-error a rank is no undefined
        sortBy(numbers, giveNothing)
        // @ts-expect-error a rank is no object
        sortBy(numbers, giveObject)
        // @ts-expect-error a sync form takes no promise
        sortBy(numbers, giveNumberLater)
        // @ts-expect-error a sync form takes no options
        sortBy(numbers, giveNumber, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(sortBy.iterable).toEqualTypeOf<typeof sortIterableBy>()
        expectTypeOf(sortBy.asyncIterable).toEqualTypeOf<typeof sortAsyncIterableBy>()
      })
    })
  })
})
