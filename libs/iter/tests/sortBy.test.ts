import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortAsyncIterableBy } from '../src/core/sortAsyncIterableBy'
import { sortBy } from '../src/sortBy'
import { sortIterableBy } from '../src/core/sortIterableBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
}
interface Player {
  score?: number
  nick?: string
  born?: Date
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
declare const users: User[]
declare const usersByName: Map<string, User>
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const giveNumber: () => number
declare const giveText: () => string
declare const giveBigint: () => bigint
declare const giveDate: () => Date
declare const giveBoolean: () => boolean
declare const giveNothing: () => undefined
declare const giveObject: () => object
declare const giveTextForAny: (value: any) => string
declare const giveTextLater: () => Promise<string>
declare const players: Player[]

function* generate() {
  yield 1
}

describe(sortBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sortBy(['ccc', 'a', 'bb'], { by: 'length', numeric: true }),
        ['a', 'bb', 'ccc'],
        'an array'
      )
      assert.deepStrictEqual(
        sortBy(
          new Map([
            ['x', 'bb'],
            ['y', 'a'],
          ]),
          { by: 'length', numeric: true }
        ),
        new Map([
          ['y', 'a'],
          ['x', 'bb'],
        ]),
        'a Map'
      )
      assert.deepStrictEqual(
        sortBy(new Set(['bb', 'a']), { by: 'length', numeric: true }),
        new Set(['a', 'bb']),
        'a Set'
      )
      assert.deepStrictEqual(
        Object.keys(sortBy({ x: 'bb', y: 'a' }, { by: 'length', numeric: true })),
        ['y', 'x'],
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const byLength = {
      by: (...args: unknown[]) => {
        calls.push(args)
        return (args[0] as string).length
      },
      numeric: true,
    } as const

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

  it('should order each kind of collection by several keys, each as it says', () => {
    const byLength = { by: 'length', numeric: true } as const
    const descending = { by: String, descending: true }
    expect(sortBy(['bb', 'c', 'aa'], byLength, descending)).toEqual(['c', 'bb', 'aa'])
    expect([
      ...sortBy(
        new Map([
          ['x', 'bb'],
          ['y', 'c'],
          ['z', 'aa'],
        ]),
        byLength,
        descending
      ),
    ]).toEqual([
      ['y', 'c'],
      ['x', 'bb'],
      ['z', 'aa'],
    ])
    expect([...sortBy(new Set(['bb', 'c', 'aa']), byLength, descending)]).toEqual(['c', 'bb', 'aa'])
    expect(Object.keys(sortBy({ x: 'bb', y: 'c', z: 'aa' }, byLength, descending))).toEqual(['y', 'x', 'z'])
    expect(sortBy.iterable(new Set(['bb', 'c', 'aa']), byLength, descending)).toEqual(['c', 'bb', 'aa'])
  })

  it('should order each kind of collection by the name of a property of its values', () => {
    const bo = { name: 'Bo', age: 7 }
    const ann = { name: 'Ann', age: 31 }
    const youngAnn = { name: 'Ann', age: 5 }
    const oldestFirst = { by: 'age', numeric: true, descending: true } as const
    expect(sortBy([bo, ann, youngAnn], 'name', oldestFirst)).toEqual([ann, youngAnn, bo])
    expect([
      ...sortBy(
        new Map([
          ['x', bo],
          ['y', ann],
          ['z', youngAnn],
        ]),
        'name',
        oldestFirst
      ).keys(),
    ]).toEqual(['y', 'z', 'x'])
    expect([...sortBy(new Set([bo, ann, youngAnn]), 'name', oldestFirst)]).toEqual([ann, youngAnn, bo])
    expect(Object.keys(sortBy({ x: bo, y: ann, z: youngAnn }, 'name', oldestFirst))).toEqual(['y', 'z', 'x'])
    expect(sortBy.iterable(new Set([bo, ann, youngAnn]), 'name', oldestFirst)).toEqual([ann, youngAnn, bo])
  })

  it('should put a value whose property is missing last, with each method', () => {
    const players = [{ score: 10, nick: 'b' }, {}, { score: 9, nick: 'a' }] as Player[]
    const [ten, none, nine] = players
    expect(sortBy(players, { by: 'score', numeric: true })).toEqual([nine, ten, none])
    expect(sortBy(players, { by: 'nick', natural: true, descending: true })).toEqual([ten, nine, none])
    expect(sortBy(players, { by: 'nick', locale: 'en' })).toEqual([nine, ten, none])
  })

  it('should carry its forms for other iterables', () => {
    expect(sortBy.iterable).toBe(sortIterableBy)
    expect(sortBy.asyncIterable).toBe(sortAsyncIterableBy)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = sortBy(object, (value) => {
      return String(value)
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'b', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', () => {
    const result = sortBy({ b: 1, 2: 9, 1: 5, a: 0 }, (value) => {
      return String(value)
    })
    expect(Object.keys(result)).toEqual(['1', '2', 'a', 'b'])
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = sortBy(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return key
    })
    expect(result).toEqual(numbered)
    expectTypeOf(result).toEqualTypeOf<{ 1: string; 2: string }>()
  })

  it('should leave the symbol keys of an object out, also in the type', () => {
    const marked = { b: 'x', a: 'x', [Symbol.toStringTag]: 'Marked' }
    const result = sortBy(marked, String)
    expect(Object.getOwnPropertySymbols(result)).toEqual([])
    expect(result).toEqual({ b: 'x', a: 'x' })
    expectTypeOf(result).toEqualTypeOf<{ b: string; a: string }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(numbers, giveText)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(readonlyNumbers, giveText)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy([1, 2, 3] as const, giveText)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(sortBy(map, giveText)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sortBy(readonlyMap, giveText)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortBy(ages, giveText)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortBy(set, giveText)).toEqualTypeOf<Set<number | string>>()
        expectTypeOf(sortBy(readonlySet, giveText)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortBy(record, giveText)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(sortBy(user, giveText)).toEqualTypeOf<User>()
      })
    })

    it('should take a rank whose string orders it, or undefined', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(numbers, giveBoolean)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(numbers, giveNothing)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(numbers, giveText)).toEqualTypeOf<number[]>()
      })
    })

    it('should take several keys, a key with an order among them, for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(numbers, giveBoolean, giveText)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(numbers, { by: giveText, descending: true })).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortBy(map, { by: giveNumber, numeric: true }, { by: giveText, natural: true })
        ).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(sortBy(set, { by: giveText, locale: 'da' }, { by: giveDate, numeric: true })).toEqualTypeOf<
          Set<number | string>
        >()
        expectTypeOf(sortBy(record, { by: giveText, locale: true, natural: true })).toEqualTypeOf<{
          a: number
          b: string
        }>()
        sortBy(record, {
          by: (value, key, container) => {
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
            expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
            return key
          },
          natural: true,
        })
      })
    })

    it('should take the name of a property of the value, for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(users, 'name', { by: 'name', descending: true })).toEqualTypeOf<User[]>()
        expectTypeOf(
          sortBy(usersByName, { by: 'age', numeric: true }, { by: 'name', natural: true })
        ).toEqualTypeOf<Map<string, User>>()
        expectTypeOf(sortBy(new Set(users), 'name')).toEqualTypeOf<Set<User>>()
        expectTypeOf(sortBy({ a: user, b: user }, { by: 'age', numeric: true })).toEqualTypeOf<{
          a: User
          b: User
        }>()
        expectTypeOf(sortBy.iterable(new Set(users), 'name')).toEqualTypeOf<User[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortBy(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return ''
        })
        sortBy(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return ''
        })
        sortBy(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return ''
        })
        sortBy(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return ''
        })
      })
    })

    it('should need a method for a number, a bigint and a Date', () => {
      typeOnly(() => {
        // @ts-expect-error a number needs numeric
        sortBy(numbers, giveNumber)
        // @ts-expect-error a number needs numeric in a key with an order too
        sortBy(map, { by: giveNumber, descending: true })
        // @ts-expect-error a bigint needs numeric
        sortBy(set, giveBigint)
        // @ts-expect-error a Date needs numeric
        sortBy(record, giveDate)
        // @ts-expect-error a property that holds a number needs numeric
        sortBy(users, 'age')
        // @ts-expect-error a later key needs it too
        sortBy(users, 'name', 'age')
      })
    })

    it('should take a rank that may be undefined with each method', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(players, { by: 'score', numeric: true })).toEqualTypeOf<Player[]>()
        expectTypeOf(sortBy(players, { by: 'nick', natural: true })).toEqualTypeOf<Player[]>()
        expectTypeOf(sortBy(players, { by: 'nick', locale: true })).toEqualTypeOf<Player[]>()
        expectTypeOf(
          sortBy(players, {
            by: (player) => {
              return player.born
            },
            numeric: true,
          })
        ).toEqualTypeOf<Player[]>()
      })
    })

    it('should take a selector in a generic function, where it takes no name of a property', () => {
      const byId = <T extends { id: string }>(values: readonly T[]) => {
        return sortBy(values, (value) => {
          return value.id
        })
      }
      expect(byId([{ id: 'b' }, { id: 'a' }])).toEqual([{ id: 'a' }, { id: 'b' }])
      expectTypeOf(byId<{ id: 'a' }>).returns.toEqualTypeOf<{ id: 'a' }[]>()
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(sortBy(anything, giveText)).toBeAny()
        expectTypeOf(sortBy(numbers, giveTextForAny)).toEqualTypeOf<number[]>()
        expectTypeOf(sortBy(anything, 'name', { by: 'age', numeric: true })).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        sortBy(iterable, giveText)
        // @ts-expect-error a generator has its own function
        sortBy(generate(), giveText)
        // @ts-expect-error a Promise is to be awaited first
        sortBy(later, giveText)
        // @ts-expect-error an AsyncIterable is no plain object
        sortBy(stream, giveText)
        // @ts-expect-error a string has its own function
        sortBy('ab', giveText)
        // @ts-expect-error a typed array has its own function
        sortBy(new Uint8Array(2), giveText)
        // @ts-expect-error an object has no string to be ordered by
        sortBy(numbers, giveObject)
        // @ts-expect-error a sync form takes no promise
        sortBy(numbers, giveTextLater)
        // @ts-expect-error the value has no such property
        sortBy(users, 'nam')
        // @ts-expect-error natural is for a property that holds a string
        sortBy(users, { by: 'age', natural: true })
        // @ts-expect-error numeric is for a property that holds a number, a bigint or a Date
        sortBy(users, { by: 'name', numeric: true })
        // @ts-expect-error a number has no property to be ordered by
        sortBy(numbers, 'toFixed')
        // @ts-expect-error it takes at least one key
        sortBy(numbers)
        // @ts-expect-error numeric is for a number, a bigint or a Date
        sortBy(numbers, { by: giveText, numeric: true })
        // @ts-expect-error locale is for a string
        sortBy(map, { by: giveNumber, locale: true })
        // @ts-expect-error a key has no such option
        sortBy(set, { by: giveText, descendng: true })
        // @ts-expect-error an object has no string to be ordered by in a key with an order either
        sortBy(record, { by: giveObject, descending: true })
        // @ts-expect-error a sync form takes no options
        sortBy(numbers, giveText, { concurrency: 2 })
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
