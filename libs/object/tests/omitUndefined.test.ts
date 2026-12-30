import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { omitUndefined } from '../src/omitUndefined'

describe(omitUndefined.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(omitUndefined({ a: 1, b: undefined, c: null }), { a: 1, c: null })
    }).not.toThrow()
  })

  it('should omit the properties whose value is undefined', () => {
    expect(omitUndefined({ a: 1, b: undefined, c: 'c' })).toEqual({ a: 1, c: 'c' })
    expect(Object.keys(omitUndefined({ a: undefined, b: 1 }))).toEqual(['b'])
  })

  it('should omit several properties', () => {
    expect(omitUndefined({ a: undefined, b: undefined, c: 1 })).toEqual({ c: 1 })
  })

  it('should keep null and other falsy values', () => {
    const obj = { a: null, b: 0, c: '', d: false, e: NaN }
    expect(omitUndefined(obj)).toEqual(obj)
  })

  it('should return a copy of all properties when none is undefined', () => {
    const obj = { a: 1, b: 'b' }
    const result = omitUndefined(obj)
    expect(result).toEqual(obj)
    expect(result).not.toBe(obj)
  })

  it('should return an empty object for an empty object', () => {
    expect(omitUndefined({})).toEqual({})
  })

  it('should return an empty object when every property is undefined', () => {
    expect(omitUndefined({ a: undefined, b: undefined })).toEqual({})
  })

  it('should not change the given object', () => {
    const obj = { a: 1, b: undefined }
    omitUndefined(obj)
    expect('b' in obj).toBe(true)
    expect(obj).toEqual({ a: 1, b: undefined })
  })

  it('should not compile for an iterable and a Promise, and throw for them and an instance of a class', () => {
    expect(() => {
      // @ts-expect-error a Promise is to be awaited first
      omitUndefined(Promise.resolve({ a: 1 }))
    }).toThrow('a Promise: await it first')
    expect(() => {
      // @ts-expect-error an array
      omitUndefined([1])
    }).toThrow(TypeError)
    expect(() => {
      return omitUndefined(new Date())
    }).toThrow(TypeError)
  })

  describe('type', () => {
    it('should make a key that may be undefined optional and keep the others', () => {
      const obj: { a: string | undefined; b: number } = { a: undefined, b: 1 }
      expectTypeOf(omitUndefined(obj)).toEqualTypeOf<{ b: number; a?: string | undefined }>()
    })

    it('should keep every key required when no property can be undefined', () => {
      expectTypeOf(omitUndefined({ a: 'a', b: 1 })).toEqualTypeOf<{ a: string; b: number }>()
    })

    it('should keep an optional key optional', () => {
      const obj: { a?: string; b: number } = { b: 1 }
      expectTypeOf(omitUndefined(obj)).toEqualTypeOf<{ b: number; a?: string | undefined }>()
    })
  })

  it('should keep an own __proto__ key as a key, and set no prototype', () => {
    const result = omitUndefined(JSON.parse('{"__proto__":{"p":1},"a":1}') as Record<string, unknown>)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
})
