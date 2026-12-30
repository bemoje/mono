import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { uniqueKeys } from '../src/uniqueKeys'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const anything: any

describe(uniqueKeys.name, () => {
  it('examples', () => {
    expect(() => {
      const objects = [
        { a: 1, b: 2, d: 4 },
        { a: 1, b: 2, c: 3 },
      ]
      assert.deepStrictEqual(uniqueKeys(objects), ['a', 'b', 'd', 'c'])
    }).not.toThrow()
  })

  it('should give an empty array for no objects, and for empty ones', () => {
    expect(uniqueKeys([])).toEqual([])
    expect(uniqueKeys([{}, {}])).toEqual([])
  })

  it('should pass over an object with no keys', () => {
    expect(uniqueKeys([{ a: 1 }, {}, { b: 2 }])).toEqual(['a', 'b'])
  })

  it('should give a number key as its string, and no symbol key', () => {
    const symbolKey = Symbol('s')
    const keys = uniqueKeys([{ 1: 'one', [symbolKey]: 1 }, { 2: 'two' }])
    expect(keys).toEqual(['1', '2'])
    expectTypeOf(keys).toEqualTypeOf<('1' | '2')[]>()
  })

  it('should refuse null and a hole in the array, and say so', () => {
    const loose = uniqueKeys as (objects: unknown) => unknown
    expect(() => {
      return loose([null])
    }).toThrow(
      new TypeError('The array of uniqueKeys takes a plain object, not null: for none, give an empty one.')
    )
    const withHole: unknown[] = []
    withHole[1] = { a: 1 }
    expect(() => {
      return loose(withHole)
    }).toThrow(
      new TypeError('The array of uniqueKeys takes a plain object, not undefined: for none, give an empty one.')
    )
  })

  it('should refuse what is no array of plain objects', () => {
    expect(() => {
      // @ts-expect-error an object
      return uniqueKeys({ a: 1 })
    }).toThrow(new TypeError('uniqueKeys takes an array, not a plain object.'))
    expect(() => {
      // @ts-expect-error a Date
      return uniqueKeys([new Date(0)])
    }).toThrow(new TypeError('The array of uniqueKeys takes a plain object, not an instance of Date.'))
  })

  it('should type the keys that any object has', () => {
    typeOnly(() => {
      expectTypeOf(uniqueKeys([{ a: 1, b: 2 }, { c: 1 }])).toEqualTypeOf<('a' | 'b' | 'c')[]>()
      expectTypeOf(uniqueKeys([{ a: 1 }, { b: 1 }] as const)).toEqualTypeOf<('a' | 'b')[]>()
      expectTypeOf(uniqueKeys([])).toEqualTypeOf<string[]>()
      expectTypeOf(uniqueKeys(anything)).toEqualTypeOf<string[]>()
    })
  })
})
