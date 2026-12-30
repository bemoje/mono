import { describe } from 'vitest'
import { entriesOf } from '../src/entriesOf'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const counts: Record<string, number>
declare const names: Record<number, string>
declare const either: { a: 1 } | { b: 2 }
declare const anything: any

describe(entriesOf.name, () => {
  it('should behave identically to Object.entries()', () => {
    const obj = { a: 1, b: 2 }
    expect(entriesOf(obj)).toEqual(Object.entries(obj))
  })

  it('should handle empty objects gracefully', () => {
    const result = entriesOf({})
    expect(result).toEqual([])
  })

  describe('a Map', () => {
    it('should give its entries', () => {
      const map = new Map([
        ['a', 1],
        [2, 'b'],
      ] as [string | number, number | string][])
      expect(entriesOf(map)).toEqual([
        ['a', 1],
        [2, 'b'],
      ])
    })

    it('should give an empty array for an empty Map', () => {
      expect(entriesOf(new Map())).toEqual([])
    })
  })

  it('should take a number key as its string, with its value', () => {
    const result = entriesOf({ 1: 'one', 2: 'two' })
    expect(result).toEqual([
      ['1', 'one'],
      ['2', 'two'],
    ])
    expectTypeOf(result).toEqualTypeOf<(['1', string] | ['2', string])[]>()
  })

  it('should let the key narrow the value', () => {
    const lengths = entriesOf({ a: 'xy', b: 3 }).map(([key, value]) => {
      if (key === 'a') {
        expectTypeOf(value).toEqualTypeOf<string>()
        return value.length
      }
      expectTypeOf(value).toEqualTypeOf<number>()
      return value
    })
    expect(lengths).toEqual([2, 3])
  })

  it('should leave out a symbol key', () => {
    const result = entriesOf({ [Symbol.toStringTag]: 'x' })
    expect(result).toEqual([])
    expectTypeOf(result).toEqualTypeOf<never[]>()
  })

  it('should refuse a Set, an array, an iterator, a Promise and an instance of a class', () => {
    expect(() => {
      // @ts-expect-error a Set
      entriesOf(new Set([1]))
    }).toThrow(new TypeError('entriesOf takes a Map or a plain object, not a Set.'))
    expect(() => {
      // @ts-expect-error an array
      entriesOf([1])
    }).toThrow(new TypeError('entriesOf takes a Map or a plain object, not an array.'))
    expect(() => {
      // @ts-expect-error an iterator
      entriesOf(new Map([['a', 1]]).values())
    }).toThrow(new TypeError('entriesOf takes a Map or a plain object, not an iterable.'))
    expect(() => {
      // @ts-expect-error a Promise
      entriesOf(Promise.resolve({ a: 1 }))
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error a Date
      entriesOf(new Date())
    }).toThrow(TypeError)
    expect(() => {
      return entriesOf(new URL('https://example.com'))
    }).toThrow(TypeError)
  })

  describe('types', () => {
    it('should type a record, a union and any', () => {
      typeOnly(() => {
        expectTypeOf(entriesOf(counts)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(entriesOf(names)).toEqualTypeOf<[`${number}`, string][]>()
        expectTypeOf(entriesOf(either)).toEqualTypeOf<(['a', 1] | ['b', 2])[]>()
        // Of a Map a key may be anything
        expectTypeOf(entriesOf(anything)).toEqualTypeOf<[any, any][]>()
      })
    })

    it('should type the entries of a Map', () => {
      expectTypeOf(entriesOf(new Map<string, number>())).toEqualTypeOf<[string, number][]>()
    })

    it('should type the entries of an object', () => {
      expectTypeOf(entriesOf({ a: 1, b: 'x' })).toEqualTypeOf<(['a', number] | ['b', string])[]>()
    })
  })
})
