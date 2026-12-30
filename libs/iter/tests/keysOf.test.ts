import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keysOf } from '../src/keysOf'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const counts: Record<string, number>
declare const names: Record<number, string>
declare const either: { a: 1 } | { b: 2 }
declare const anything: any

describe(keysOf.name, () => {
  it('should behave identically to Object.keys()', () => {
    const obj = { a: 1, b: 2 }
    expect(keysOf(obj)).toEqual(Object.keys(obj))
  })

  it('should handle empty objects gracefully', () => {
    const result = keysOf({})
    expect(result).toEqual([])
  })

  describe('a Map', () => {
    it('should give its keys', () => {
      const map = new Map<string | number, number>([
        ['a', 1],
        [2, 2],
      ])
      expect(keysOf(map)).toEqual(['a', 2])
    })

    it('should give an empty array for an empty Map', () => {
      expect(keysOf(new Map())).toEqual([])
    })
  })

  it('should take a number key as its string, with its value', () => {
    const result = keysOf({ 1: 'one', 2: 'two' })
    expect(result).toEqual(['1', '2'])
    expectTypeOf(result).toEqualTypeOf<('1' | '2')[]>()
  })

  it('should not read the values', () => {
    const lazy = {
      get a(): number {
        throw new Error('read')
      },
    }
    expect(keysOf(lazy)).toEqual(['a'])
  })

  it('should leave out a symbol key', () => {
    const result = keysOf({ [Symbol.toStringTag]: 'x' })
    expect(result).toEqual([])
    expectTypeOf(result).toEqualTypeOf<never[]>()
  })

  it('should refuse a Set, an array, an iterator, a Promise and an instance of a class', () => {
    expect(() => {
      // @ts-expect-error a Set
      keysOf(new Set([1]))
    }).toThrow(new TypeError('keysOf takes a Map or a plain object, not a Set.'))
    expect(() => {
      // @ts-expect-error an array
      keysOf([1])
    }).toThrow(new TypeError('keysOf takes a Map or a plain object, not an array.'))
    expect(() => {
      // @ts-expect-error an iterator
      keysOf(new Map([['a', 1]]).values())
    }).toThrow(new TypeError('keysOf takes a Map or a plain object, not an iterable.'))
    expect(() => {
      // @ts-expect-error a Promise
      keysOf(Promise.resolve({ a: 1 }))
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error a Date
      keysOf(new Date())
    }).toThrow(TypeError)
    expect(() => {
      return keysOf(new URL('https://example.com'))
    }).toThrow(TypeError)
  })

  describe('types', () => {
    it('should type a record, a union and any', () => {
      typeOnly(() => {
        expectTypeOf(keysOf(counts)).toEqualTypeOf<string[]>()
        expectTypeOf(keysOf(names)).toEqualTypeOf<`${number}`[]>()
        expectTypeOf(keysOf(either)).toEqualTypeOf<('a' | 'b')[]>()
        // Of a Map a key may be anything
        expectTypeOf(keysOf(anything)).toEqualTypeOf<any[]>()
      })
    })

    it('should type the keys of a Map', () => {
      expectTypeOf(keysOf(new Map<symbol, number>())).toEqualTypeOf<symbol[]>()
    })

    it('should type the keys of an object', () => {
      expectTypeOf(keysOf({ a: 1, b: 'x' })).toEqualTypeOf<('a' | 'b')[]>()
    })
  })
})
