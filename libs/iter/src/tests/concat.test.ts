import assert from 'node:assert'
import { concat } from '../concat'
import { concatAsyncIterables } from '../core/concatAsyncIterables'
import { concatIterables } from '../core/concatIterables'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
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
declare const strings: string[]
declare const stringSet: Set<string>
declare const flags: Map<number, string>
declare const readonlyNumbers: readonly number[]
declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
declare const record: { a: number; b: string }
declare const other: { c: boolean }
declare const third: { d: Date }
declare const user: User
declare const iterable: Iterable<number>

function* generate() {
  yield 1
}

describe(concat.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(concat([1], [2], [3]), [1, 2, 3], 'arrays')
      assert.deepStrictEqual(
        concat(new Map([['a', 1]]), new Map([['b', 2]])),
        new Map([
          ['a', 1],
          ['b', 2],
        ]),
        'Maps'
      )
      assert.deepStrictEqual(concat(new Set([1, 2]), new Set([2, 3])), new Set([1, 2, 3]), 'Sets')
      assert.deepStrictEqual(concat({ a: 1 }, { b: 2 }), { a: 1, b: 2 }, 'plain objects')
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const first = [1, 2]
    const second = [3]
    const joined = concat(first, second, [4])
    expect(Array.isArray(joined)).toBe(true)
    expect(joined).toEqual([1, 2, 3, 4])
    expect(joined).not.toBe(first)
    expect(first).toEqual([1, 2])
    expect(second).toEqual([3])
    expect(concat([[1]], [[2]])).toEqual([[1], [2]])

    const firstMap = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const secondMap = new Map([
      ['b', 3],
      ['c', 4],
    ])
    const joinedMap = concat(firstMap, secondMap)
    expect(joinedMap).toBeInstanceOf(Map)
    expect([...joinedMap]).toEqual([
      ['a', 1],
      ['b', 3],
      ['c', 4],
    ])
    expect([...firstMap]).toEqual([
      ['a', 1],
      ['b', 2],
    ])
    expect([...secondMap]).toEqual([
      ['b', 3],
      ['c', 4],
    ])

    const firstSet = new Set([1, 2])
    const secondSet = new Set([2, 3])
    const joinedSet = concat(firstSet, secondSet, new Set([4]))
    expect(joinedSet).toBeInstanceOf(Set)
    expect([...joinedSet]).toEqual([1, 2, 3, 4])
    expect([...firstSet]).toEqual([1, 2])
    expect([...secondSet]).toEqual([2, 3])

    const firstObject = { a: 1, b: 2 }
    const secondObject = { b: 3, c: 4 }
    const joinedObject = concat(firstObject, secondObject)
    expect(joinedObject).toEqual({ a: 1, b: 3, c: 4 })
    expect(Object.keys(joinedObject)).toEqual(['a', 'b', 'c'])
    expect(Object.getPrototypeOf(joinedObject)).toBe(Object.prototype)
    expect(firstObject).toEqual({ a: 1, b: 2 })
    expect(secondObject).toEqual({ b: 3, c: 4 })
    expect(concat({ a: 1 }, { a: 2 }, { a: 3 })).toEqual({ a: 3 })
    expect(concat({ a: 1 }, { b: 2 }, { c: 3 }, { d: 4 })).toEqual({ a: 1, b: 2, c: 3, d: 4 })
  })

  it('should keep a hole, as the native concat does', () => {
    const sparse: number[] = []
    sparse[1] = 1
    const joined = concat(sparse, [2])
    expect(Object.keys(joined)).toEqual(['1', '2'])
    expect(joined).toHaveLength(3)
    expect(joined).toEqual(sparse.concat([2]))
  })
  it('should carry its forms for other iterables', () => {
    expect(concat.iterables).toBe(concatIterables)
    expect(concat.asyncIterables).toBe(concatAsyncIterables)
  })

  it('should put the value of a later key in the place of the earlier one', () => {
    const maps = [{ a: 1, b: 2 }, { b: 3, c: 4 }, { a: 5 }].map((entries) => {
      return new Map<string, number>(Object.entries(entries))
    })
    const [first, ...rest] = maps
    expect([...concat(first, ...rest)]).toEqual([
      ['a', 5],
      ['b', 3],
      ['c', 4],
    ])
    expect(Object.entries(concat({ a: 1, b: 2 }, { b: 3, c: 4 }, { a: 5 }))).toEqual([
      ['a', 5],
      ['b', 3],
      ['c', 4],
    ])
  })

  it('should give a copy of a single collection', () => {
    const map = new Map([['a', 1]])
    const object = { a: 1 }
    expect(concat(map)).toEqual(map)
    expect(concat(map)).not.toBe(map)
    expect(concat(object)).toEqual(object)
    expect(concat(object)).not.toBe(object)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const first = JSON.parse('{"__proto__":1}') as Record<string, number>
    const second = JSON.parse('{"__proto__":2,"a":3}') as Record<string, number>
    const result = concat(first, second)
    expect(Object.entries(result)).toEqual([
      ['__proto__', 2],
      ['a', 3],
    ])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', () => {
    const result = concat({ b: 1, 2: 'x' }, { a: 2, 1: 'y' })
    expect(Object.keys(result)).toEqual(['1', '2', 'b', 'a'])
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(concat(numbers, readonlyNumbers)).toEqualTypeOf<number[]>()
        expectTypeOf(concat(readonlyNumbers, numbers, numbers)).toEqualTypeOf<number[]>()
        expectTypeOf(concat([1, 2] as const, [3] as const)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(concat(map, map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(concat(readonlyMap, map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(concat(ages, map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(concat(set, set)).toEqualTypeOf<Set<number>>()
        expectTypeOf(concat(readonlySet, set)).toEqualTypeOf<Set<number>>()
      })
    })

    it('should give the union for arrays of different types', () => {
      typeOnly(() => {
        expectTypeOf(concat(strings, numbers)).toEqualTypeOf<(string | number)[]>()
        expectTypeOf(concat(strings, numbers, [true])).toEqualTypeOf<(string | number | boolean)[]>()
        expectTypeOf(concat(strings, readonlyNumbers)).toEqualTypeOf<(string | number)[]>()
        expectTypeOf(concat(['a'], [1])).toEqualTypeOf<(string | number)[]>()
      })
    })

    it('should give the union for Sets of different types', () => {
      typeOnly(() => {
        expectTypeOf(concat(stringSet, set)).toEqualTypeOf<Set<string | number>>()
        expectTypeOf(concat(stringSet, set, new Set([true]))).toEqualTypeOf<Set<string | number | boolean>>()
        expectTypeOf(concat(stringSet, readonlySet)).toEqualTypeOf<Set<string | number>>()
      })
    })

    it('should give the union for Maps of different types', () => {
      typeOnly(() => {
        expectTypeOf(concat(map, flags)).toEqualTypeOf<Map<string | number, number | string>>()
        expectTypeOf(concat(map, flags, new Map([[true, new Date()]]))).toEqualTypeOf<
          Map<string | number | boolean, number | string | Date>
        >()
        expectTypeOf(concat(readonlyMap, flags)).toEqualTypeOf<Map<string | number, number | string>>()
      })
    })

    it('should give the union for the forms of other iterables', () => {
      typeOnly(() => {
        expectTypeOf(concat.iterables(numbers, stringSet)).toEqualTypeOf<IterableIterator<number | string>>()
        expectTypeOf(concat.asyncIterables(numbers, stringSet)).toEqualTypeOf<
          AsyncIterableIterator<number | string>
        >()
      })
    })

    it('should keep the type of same-typed collections', () => {
      typeOnly(() => {
        expectTypeOf(concat(strings, strings)).toEqualTypeOf<string[]>()
        expectTypeOf(concat(stringSet, stringSet)).toEqualTypeOf<Set<string>>()
        expectTypeOf(concat(flags, flags)).toEqualTypeOf<Map<number, string>>()
        expectTypeOf(concat.iterables(numbers, set)).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(concat.asyncIterables(numbers, set)).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should still take an explicit type argument', () => {
      typeOnly(() => {
        expectTypeOf(concat<string | number>(strings, numbers)).toEqualTypeOf<(string | number)[]>()
        expectTypeOf(concat<string | number>(stringSet, set)).toEqualTypeOf<Set<string | number>>()
        expectTypeOf(concat<string | number, number | string>(map, flags)).toEqualTypeOf<
          Map<string | number, number | string>
        >()
        expectTypeOf(concat.iterables<string | number>(strings, numbers)).toEqualTypeOf<
          IterableIterator<string | number>
        >()
        expectTypeOf(concat.asyncIterables<string | number>(strings, numbers)).toEqualTypeOf<
          AsyncIterableIterator<string | number>
        >()
      })
    })

    it('should infer the result for objects, as an intersection', () => {
      typeOnly(() => {
        expectTypeOf(concat(record, other)).toEqualTypeOf<{ a: number; b: string; c: boolean }>()
        expectTypeOf(concat(record, other, third)).toEqualTypeOf<{ a: number; b: string; c: boolean; d: Date }>()
        expectTypeOf(concat(user, record)).toEqualTypeOf<{ name: string; age: number; a: number; b: string }>()
        expectTypeOf(concat(record, record, record, record)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(concat(user, user)).toEqualTypeOf<User>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        concat(iterable, iterable)
        // @ts-expect-error a generator has its own function
        concat(generate(), generate())
        // @ts-expect-error a string has its own function
        concat('ab', 'cd')
        // @ts-expect-error a typed array has its own function
        concat(new Uint8Array(2), new Uint8Array(2))
        // @ts-expect-error a collection of one kind only
        concat(numbers, set)
        // @ts-expect-error a collection of one kind only
        concat(map, set)
        // @ts-expect-error a collection of one kind only
        concat(set, record)
        // @ts-expect-error a generator is no collection of a kind, also after one of another type
        concat(generate(), generate(), numbers)
        // @ts-expect-error an object takes no array
        concat({ a: 1 }, [1, 2])
        // @ts-expect-error an array takes no object
        concat(numbers, { a: 1 })
        // @ts-expect-error a sync form takes no callback
        concat(numbers, numbers, () => {
          return true
        })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(concat.iterables).toEqualTypeOf<typeof concatIterables>()
        expectTypeOf(concat.asyncIterables).toEqualTypeOf<typeof concatAsyncIterables>()
      })
    })
  })
})
