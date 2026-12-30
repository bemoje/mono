import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { omitValues } from '../src/omitValues'

describe(omitValues.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(omitValues({ a: 1, b: 'b', c: false }, [1]), { b: 'b', c: false })
      assert.deepStrictEqual(omitValues({ a: 1, b: 2, c: 3 }, [1, 3]), { b: 2 })
    }).not.toThrow()
  })

  describe('runtime', () => {
    it('should omit the properties whose value is a given value', () => {
      expect(omitValues({ a: 1, b: 'b', c: false }, [1])).toEqual({ b: 'b', c: false })
    })

    it('should omit every property whose value is one of several given values', () => {
      expect(omitValues({ a: 1, b: 2, c: 3, d: 'x' }, [1, 3, 'x'])).toEqual({ b: 2 })
    })

    it('should omit all properties that hold the same value', () => {
      expect(omitValues({ a: 1, b: 1, c: 2 }, [1])).toEqual({ c: 2 })
    })

    it('should return a copy of all properties when no value matches', () => {
      expect(omitValues({ a: 1, b: 'b' }, [2 as number])).toEqual({ a: 1, b: 'b' })
    })

    it('should return a copy of all properties when no values are given', () => {
      const obj = { a: 1, b: 'b' }
      const result = omitValues(obj, [])
      expect(result).toEqual(obj)
      expect(result).not.toBe(obj)
    })

    it('should return an empty object for an empty object', () => {
      expect(omitValues({} as Record<string, number>, [1])).toEqual({})
    })

    it('should omit nothing but a value of the same strict type', () => {
      expect(omitValues({ a: 1, b: '1', c: true }, [1])).toEqual({ b: '1', c: true })
    })

    it('should omit undefined and null as values', () => {
      expect(omitValues({ a: undefined, b: null, c: 0 }, [undefined, null])).toEqual({ c: 0 })
    })

    it('should omit a mix of null, undefined and a number', () => {
      expect(omitValues({ a: null, b: undefined, c: 1, d: 2, e: 'e' }, [null, undefined, 1])).toEqual({
        d: 2,
        e: 'e',
      })
    })

    it('should accept a value that no property holds', () => {
      expect(omitValues({ a: 1 }, ['x'])).toEqual({ a: 1 })
    })

    it('should omit NaN', () => {
      expect(omitValues({ a: NaN, b: 1 }, [NaN])).toEqual({ b: 1 })
    })

    it('should keep an own __proto__ key as a key, and set no prototype', () => {
      const parsed = JSON.parse('{"__proto__":{"p":1},"a":1,"b":2}') as Record<string, unknown>
      const result = omitValues(parsed, [2])
      expect(Object.keys(result)).toEqual(['__proto__', 'a'])
      expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
      expect(result.p).toBeUndefined()
    })

    it('should leave out symbol keys and keys that are not enumerable', () => {
      const obj = Object.defineProperty({ [Symbol('s')]: 1, a: 1 }, 'hidden', { value: 1 })
      expect(Reflect.ownKeys(omitValues(obj, [2]))).toEqual(['a'])

      const symbol: unique symbol = Symbol('s')
      expectTypeOf(omitValues({ [symbol]: 1, a: 1 }, ['x'])).toEqualTypeOf<{ a: number }>()
    })

    it('should not change the given object nor the given values', () => {
      const obj = { a: 1, b: 2 }
      const values = [1]
      omitValues(obj, values)
      expect(obj).toEqual({ a: 1, b: 2 })
      expect(values).toEqual([1])
    })
  })

  it('should not compile for an iterable and a Promise, and throw for them and an instance of a class', () => {
    expect(() => {
      // @ts-expect-error a Promise is to be awaited first
      omitValues(Promise.resolve({ a: 1 }), [1])
    }).toThrow('a Promise: await it first')
    expect(() => {
      // @ts-expect-error an array
      omitValues([1], [1])
    }).toThrow(TypeError)
    expect(() => {
      return omitValues(new Date(), [1])
    }).toThrow(TypeError)
  })

  describe('type', () => {
    it('should make the key of an omitted literal optional and keep the others', () => {
      const result = omitValues({ a: 1, b: 'b', c: false }, [1])
      expectTypeOf(result).toEqualTypeOf<{ b: string; c: boolean; a?: number }>()
    })

    it('should make every key whose type may hold an omitted value optional', () => {
      const obj: { k: 'x' | 'y'; n: number | null; b: boolean } = { k: 'y', n: 1, b: true }
      const result = omitValues(obj, ['x', null])
      expectTypeOf(result).toEqualTypeOf<{ b: boolean; k?: 'x' | 'y'; n?: number | null }>()
    })

    it('should make a string key optional when a string literal is omitted', () => {
      const result = omitValues({ s: 'a', n: 1 }, ['x'])
      expectTypeOf(result).toEqualTypeOf<{ n: number; s?: string }>()
    })

    it('should make the keys of a non-literal omitted value optional', () => {
      const omitted: number = 1
      const result = omitValues({ a: 1, b: 'b', c: 2 }, [omitted])
      expectTypeOf(result).toEqualTypeOf<{ b: string; a?: number; c?: number }>()
    })

    it('should accept undefined, null and a value of another type and leave every key required', () => {
      expectTypeOf(omitValues({ a: 1, b: 'b' }, [undefined])).toEqualTypeOf<{ a: number; b: string }>()
      expectTypeOf(omitValues({ a: 1, b: 'b' }, [null])).toEqualTypeOf<{ a: number; b: string }>()
      expectTypeOf(omitValues({ a: 1 }, ['x'])).toEqualTypeOf<{ a: number }>()
    })

    it('should make a key that may be null optional when null is omitted', () => {
      const obj: { a: number | null; b: string } = { a: null, b: 'b' }
      expectTypeOf(omitValues(obj, [null])).toEqualTypeOf<{ b: string; a?: number | null }>()
    })

    it('should handle a mix of values of different types', () => {
      const obj: { a: number | null; b: string; c: boolean } = { a: null, b: 'b', c: true }
      expectTypeOf(omitValues(obj, [null, undefined, 1])).toEqualTypeOf<{
        b: string
        c: boolean
        a?: number | null
      }>()
    })

    it('should infer literals without a constraint on the values', () => {
      const obj: { k: 'x' | 'y'; m: 'z' } = { k: 'y', m: 'z' }
      expectTypeOf(omitValues(obj, ['x'])).toEqualTypeOf<{ m: 'z'; k?: 'x' | 'y' }>()
    })

    it('should make every key optional for a value typed unknown', () => {
      const omitted: unknown = 1
      expectTypeOf(omitValues({ a: 1, b: 'b' }, [omitted])).toEqualTypeOf<{ a?: number; b?: string }>()
    })

    it('should make a key optional whose type overlaps an omitted one, with neither the wider', () => {
      const obj = { a: 'ab' as `a${string}` }
      const result = omitValues(obj, ['ab' as `${string}b`])
      expect(result).toEqual({})
      expectTypeOf(result).toEqualTypeOf<{ a?: `a${string}` }>()
    })

    it('should keep a record a record, and the members of a union apart', () => {
      expectTypeOf(omitValues({ a: 1 } as Record<string, number>, [1])).toEqualTypeOf<Record<string, number>>()
      const either = { a: 1 } as { a: 1 } | { b: 'x' }
      expectTypeOf(omitValues(either, [1])).toEqualTypeOf<{ a?: 1 } | { b: 'x' }>()
    })

    it('should keep every key required when the values may be none of them', () => {
      const result = omitValues({ a: 1, b: 'b' }, [])
      expectTypeOf(result).toEqualTypeOf<{ a: number; b: string }>()
    })
  })
})
