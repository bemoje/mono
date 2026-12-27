import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { objDelete } from '../objDelete'

describe('objDelete', () => {
  it('should delete a property from an object and return the modified object', () => {
    const obj = { a: 1, b: 2, c: 3 }
    const key = 'b'
    const expected = { a: 1, c: 3 }
    expect(objDelete(obj, key)).toEqual(expected)
  })

  it('should handle symbol keys', () => {
    const key = Symbol('key')
    const obj = { [key]: 'value', b: 2 }
    const expected = { b: 2 }
    expect(objDelete(obj, key)).toEqual(expected)
  })

  it('should handle number keys', () => {
    const obj = { 1: 'a', 2: 'b', 3: 'c' }
    const key = 2
    const expected = { 1: 'a', 3: 'c' }
    expect(objDelete(obj, key)).toEqual(expected)
  })

  it('should mutate the object', () => {
    const obj = { a: 1, b: 2, c: 3 }
    const copy = { ...obj }
    objDelete(obj, 'b')
    expect(obj).not.toEqual(copy)
  })

  describe('type', () => {
    it('should take an object literal and keep its other properties', () => {
      const result = objDelete({ name: 'John', age: 30 }, 'age')
      expect(result).toEqual({ name: 'John' })
      expectTypeOf(result).toEqualTypeOf<Omit<{ name: string; age: number }, 'age'>>()
      expectTypeOf(result.name).toEqualTypeOf<string>()
    })

    it('should take an optional property', () => {
      const obj: { a?: number; b: string } = { a: 1, b: 'b' }
      expectTypeOf(objDelete(obj, 'a')).toEqualTypeOf<Omit<{ a?: number; b: string }, 'a'>>()
    })

    it('should delete only one of the keys of a union', () => {
      type AB = { a: number; b: number }
      const result = objDelete({ a: 1, b: 2 }, 'a' as 'a' | 'b')
      expectTypeOf(result).toEqualTypeOf<Omit<AB, 'a'> | Omit<AB, 'b'>>()
    })

    it('should keep the type of a record', () => {
      const record: Record<string, number> = { a: 1, b: 2 }
      expectTypeOf(objDelete(record, 'a')).toEqualTypeOf<Record<string, number>>()
      expectTypeOf(objDelete(record, 'b' as string)).toEqualTypeOf<Record<string, number>>()
    })

    it('should take a key known only at run time', () => {
      const result = objDelete({ a: 1, b: 2 }, 'a' as string)
      expect(result).toEqual({ b: 2 })
      expectTypeOf(result).toEqualTypeOf<Partial<Record<string, number>>>()
    })

    it('should refuse a key that the object does not have', () => {
      // @ts-expect-error -- not a key of the object
      objDelete({ a: 1 }, 'b')
    })
  })
})
