import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { valuesOf } from '../src/valuesOf'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const counts: Record<string, number>
declare const names: Record<number, string>
declare const either: { a: 1 } | { b: 2 }
declare const anything: any

describe(valuesOf.name, () => {
  it('examples', () => {
    expect(() => {
      const obj = { a: 1, b: 2, c: 3 }
      const values = valuesOf(obj)

      // Should return array of object values
      assert(Array.isArray(values))
      assert.deepStrictEqual(values.sort(), [1, 2, 3])
    }).not.toThrow()
  })

  it('should return values of an object', () => {
    const obj = { a: 1, b: 2, c: 3 }
    const values = valuesOf(obj)

    expect(values).toEqual(expect.arrayContaining([1, 2, 3]))
    expect(values).toHaveLength(3)
  })

  it('should handle empty object', () => {
    const obj = {}
    const values = valuesOf(obj)

    expect(values).toEqual([])
  })

  it('should handle object with different value types', () => {
    const obj = { a: 1, b: 'string', c: true, d: null, e: undefined }
    const values = valuesOf(obj)

    expect(values).toEqual(expect.arrayContaining([1, 'string', true, null, undefined]))
    expect(values).toHaveLength(5)
  })

  it('should only return enumerable own properties', () => {
    const obj = { a: 1, b: 2 }
    Object.defineProperty(obj, 'hidden', { value: 'secret', enumerable: false })

    const values = valuesOf(obj)

    expect(values).toEqual(expect.arrayContaining([1, 2]))
    expect(values).not.toContain('secret')
    expect(values).toHaveLength(2)
  })

  describe('a Map', () => {
    it('should give its values', () => {
      const map = new Map<string, number>([
        ['a', 1],
        ['b', 2],
      ])
      expect(valuesOf(map)).toEqual([1, 2])
    })

    it('should give an empty array for an empty Map', () => {
      expect(valuesOf(new Map())).toEqual([])
    })
  })

  it('should take a number key as its string, with its value', () => {
    const result = valuesOf({ 1: 'one', 2: 'two' })
    expect(result).toEqual(['one', 'two'])
    expectTypeOf(result).toEqualTypeOf<string[]>()
  })

  it('should leave out a symbol key', () => {
    const result = valuesOf({ [Symbol.toStringTag]: 'x' })
    expect(result).toEqual([])
    expectTypeOf(result).toEqualTypeOf<never[]>()
  })

  it('should refuse a Set, an array, an iterator, a Promise and an instance of a class', () => {
    expect(() => {
      // @ts-expect-error a Set
      valuesOf(new Set([1]))
    }).toThrow(new TypeError('valuesOf takes a Map or a plain object, not a Set.'))
    expect(() => {
      // @ts-expect-error an array
      valuesOf([1])
    }).toThrow(new TypeError('valuesOf takes a Map or a plain object, not an array.'))
    expect(() => {
      // @ts-expect-error an iterator
      valuesOf(new Map([['a', 1]]).values())
    }).toThrow(new TypeError('valuesOf takes a Map or a plain object, not an iterable.'))
    expect(() => {
      // @ts-expect-error a Promise
      valuesOf(Promise.resolve({ a: 1 }))
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error a Date
      valuesOf(new Date())
    }).toThrow(TypeError)
    expect(() => {
      return valuesOf(new URL('https://example.com'))
    }).toThrow(TypeError)
  })

  describe('types', () => {
    it('should type a record, a union and any', () => {
      typeOnly(() => {
        expectTypeOf(valuesOf(counts)).toEqualTypeOf<number[]>()
        expectTypeOf(valuesOf(names)).toEqualTypeOf<string[]>()
        expectTypeOf(valuesOf(either)).toEqualTypeOf<(1 | 2)[]>()
        expectTypeOf(valuesOf(anything)).toEqualTypeOf<any[]>()
      })
    })

    it('should type the values of a Map', () => {
      expectTypeOf(valuesOf(new Map<string, number>())).toEqualTypeOf<number[]>()
    })

    it('should type the values of an object', () => {
      expectTypeOf(valuesOf({ a: 1, b: 'x' })).toEqualTypeOf<(string | number)[]>()
    })
  })
})
