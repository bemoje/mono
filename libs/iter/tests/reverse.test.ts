import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverse } from '../src/reverse'
import { reverseAsyncIterable } from '../src/core/reverseAsyncIterable'
import { reverseIterable } from '../src/core/reverseIterable'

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

function* generate() {
  yield 1
}

describe(reverse.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(reverse([1, 2, 3]), [3, 2, 1], 'an array')
      assert.deepStrictEqual(
        reverse(
          new Map([
            ['a', 1],
            ['b', 2],
          ])
        ),
        new Map([
          ['b', 2],
          ['a', 1],
        ]),
        'a Map'
      )
      assert.deepStrictEqual(reverse(new Set([1, 2, 3])), new Set([3, 2, 1]), 'a Set')
      assert.deepStrictEqual(Object.keys(reverse({ a: 1, b: 2 })), ['b', 'a'], 'a plain object')
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const array = [1, 2, 3]
    const reversed = reverse(array)
    expect(Array.isArray(reversed)).toBe(true)
    expect(reversed).toEqual([3, 2, 1])
    expect(reversed).not.toBe(array)
    expect(array).toEqual([1, 2, 3])

    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const reversedMap = reverse(map)
    expect(reversedMap).toBeInstanceOf(Map)
    expect(reversedMap).not.toBe(map)
    expect([...reversedMap]).toEqual([
      ['b', 2],
      ['a', 1],
    ])
    expect([...map.keys()]).toEqual(['a', 'b'])

    const set = new Set([1, 2, 3])
    const reversedSet = reverse(set)
    expect(reversedSet).toBeInstanceOf(Set)
    expect(reversedSet).not.toBe(set)
    expect([...reversedSet]).toEqual([3, 2, 1])
    expect([...set]).toEqual([1, 2, 3])

    const object = { a: 1, b: 2, c: 3 }
    const reversedObject = reverse(object)
    expect(Object.keys(reversedObject)).toEqual(['c', 'b', 'a'])
    expect(reversedObject).toEqual({ a: 1, b: 2, c: 3 })
    expect(reversedObject).not.toBe(object)
    expect(Object.getPrototypeOf(reversedObject)).toBe(Object.prototype)
    expect(Object.keys(object)).toEqual(['a', 'b', 'c'])
  })

  it('should carry its forms for other iterables', () => {
    expect(reverse.iterable).toBe(reverseIterable)
    expect(reverse.asyncIterable).toBe(reverseAsyncIterable)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    const result = reverse(object)
    expect(Object.keys(result)).toEqual(['a', '__proto__', 'b'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should put keys of an object that look like whole numbers first', () => {
    const result = reverse({ a: 1, b: 2, 2: 'x', 1: 'y' })
    expect(Object.keys(result)).toEqual(['1', '2', 'b', 'a'])
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = reverse(numbered)
    expect(result).toEqual(numbered)
    expectTypeOf(result).toEqualTypeOf<{ 1: string; 2: string }>()
  })

  it('should leave the symbol keys of an object out, also in the type', () => {
    const marked = { b: 'x', a: 'x', [Symbol.toStringTag]: 'Marked' }
    const result = reverse(marked)
    expect(Object.getOwnPropertySymbols(result)).toEqual([])
    expect(result).toEqual({ b: 'x', a: 'x' })
    expectTypeOf(result).toEqualTypeOf<{ b: string; a: string }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(reverse(numbers)).toEqualTypeOf<number[]>()
        expectTypeOf(reverse(readonlyNumbers)).toEqualTypeOf<number[]>()
        expectTypeOf(reverse([1, 2, 3] as const)).toEqualTypeOf<(1 | 2 | 3)[]>()
        expectTypeOf(reverse(map)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(reverse(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(reverse(ages)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(reverse(set)).toEqualTypeOf<Set<number | string>>()
        expectTypeOf(reverse(readonlySet)).toEqualTypeOf<Set<number>>()
        expectTypeOf(reverse(record)).toEqualTypeOf<{ a: number; b: string }>()
        expectTypeOf(reverse(user)).toEqualTypeOf<User>()
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(reverse(anything)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        reverse(iterable)
        // @ts-expect-error a generator has its own function
        reverse(generate())
        // @ts-expect-error a Promise is to be awaited first
        reverse(later)
        // @ts-expect-error an AsyncIterable is no plain object
        reverse(stream)
        // @ts-expect-error a string has its own function
        reverse('ab')
        // @ts-expect-error a typed array has its own function
        reverse(new Uint8Array(2))
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(reverse.iterable).toEqualTypeOf<typeof reverseIterable>()
        expectTypeOf(reverse.asyncIterable).toEqualTypeOf<typeof reverseAsyncIterable>()
      })
    })
  })
})
