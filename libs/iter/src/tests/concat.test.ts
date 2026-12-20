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
        // @ts-expect-error the same kind of value
        concat(numbers, ['a'])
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
