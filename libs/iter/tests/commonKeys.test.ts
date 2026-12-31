import assert from 'node:assert'
import { commonKeys } from '../src/commonKeys'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const _symbol: unique symbol
declare const anything: any

describe(commonKeys.name, () => {
  it('examples', () => {
    expect(() => {
      const objects = [
        { a: 1, b: 2, d: 4 },
        { b: 2, a: 1, c: 3 },
      ]
      assert.deepStrictEqual(commonKeys(objects), ['a', 'b'])
    }).not.toThrow()
  })

  it('should give an empty array for no objects', () => {
    expect(commonKeys([])).toEqual([])
  })

  it('should give every key of one object', () => {
    expect(commonKeys([{ a: 1, b: 2 }])).toEqual(['a', 'b'])
  })

  it('should keep the order of the first object', () => {
    expect(
      commonKeys([
        { c: 1, b: 1, a: 1 },
        { a: 1, b: 1, c: 1 },
        { b: 1, c: 1 },
      ])
    ).toEqual(['c', 'b'])
  })

  it('should give none when an object is empty or shares no key', () => {
    expect(commonKeys([{ a: 1 }, {}])).toEqual([])
    expect(commonKeys([{ a: 1 }, { b: 2 }])).toEqual([])
  })

  it('should not take an inherited or a hidden member as a key', () => {
    const hidden = Object.defineProperty({}, 'a', { value: 1, enumerable: false })
    expect(commonKeys([{ toString: 1, a: 1 }, hidden])).toEqual([])
  })

  it('should give an optional key that every object has', () => {
    const objects: { a?: number; b: number }[] = [
      { a: 1, b: 1 },
      { a: 2, b: 2 },
    ]
    const keys = commonKeys(objects)
    expect(keys).toEqual(['a', 'b'])
    expectTypeOf(keys).toEqualTypeOf<('a' | 'b')[]>()
  })

  it('should give a number key as its string, and no symbol key', () => {
    const symbolKey: typeof _symbol = Symbol('s') as typeof _symbol
    const keys = commonKeys([{ 1: 'one', [symbolKey]: 1 }])
    expect(keys).toEqual(['1'])
    expectTypeOf(keys).toEqualTypeOf<'1'[]>()
  })

  it('should refuse null and a hole in the array, and say so', () => {
    const loose = commonKeys as (objects: unknown) => unknown
    expect(() => {
      return loose([null])
    }).toThrow(
      new TypeError('The array of commonKeys takes a plain object, not null: for none, give an empty one.')
    )
    const withHole: unknown[] = []
    withHole[1] = { a: 1 }
    expect(() => {
      return loose(withHole)
    }).toThrow(
      new TypeError('The array of commonKeys takes a plain object, not undefined: for none, give an empty one.')
    )
  })

  it('should refuse what is no array of plain objects', () => {
    expect(() => {
      // @ts-expect-error an object
      return commonKeys({ a: 1 })
    }).toThrow(new TypeError('commonKeys takes an array, not a plain object.'))
    expect(() => {
      // @ts-expect-error a Map
      return commonKeys([new Map([['a', 1]])])
    }).toThrow(new TypeError('The array of commonKeys takes a plain object, not a Map.'))
    expect(() => {
      // @ts-expect-error a Promise
      return commonKeys([Promise.resolve({ a: 1 })])
    }).toThrow(TypeError)
  })

  it('should type the keys that every object has', () => {
    typeOnly(() => {
      expectTypeOf(commonKeys([{ a: 1, b: 2 }, { a: 1 }])).toEqualTypeOf<'a'[]>()
      expectTypeOf(commonKeys([{ a: 1, b: 2 }, { a: 1 }] as const)).toEqualTypeOf<'a'[]>()
      expectTypeOf(commonKeys([])).toEqualTypeOf<string[]>()
      expectTypeOf(commonKeys(anything)).toEqualTypeOf<string[]>()
    })
  })
})
