import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterObject } from '../filterObject'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(filterObject.name, () => {
  it('filters properties based on the predicate function', () => {
    const obj = { a: 1, b: 2, c: 3 }
    const predicate = (value: number) => {
      return value > 1
    }
    const result = filterObject(obj, predicate)
    expect(result).toEqual({ b: 2, c: 3 })
  })

  it('works with objects with string values', () => {
    const obj = { a: 'apple', b: 'banana', c: 'cherry' }
    const predicate = (value: string) => {
      return value.startsWith('b')
    }
    const result = filterObject(obj, predicate)
    expect(result).toEqual({ b: 'banana' })
  })

  it('works with an empty object', () => {
    const obj = {}
    const predicate = () => {
      return true
    } // Always true
    const result = filterObject(obj, predicate)
    expect(result).toEqual({})
  })

  it('returns an empty object if no keys match the predicate', () => {
    const obj = { a: 1, b: 2, c: 3 }
    const predicate = () => {
      return false
    } // Always false
    const result = filterObject(obj, predicate)
    expect(result).toEqual({})
  })

  it('passes the correct arguments to the predicate function', () => {
    const obj = { a: 1 }
    const mockPredicate = vi.fn(() => {
      return true
    })
    filterObject(obj, mockPredicate)
    expect(mockPredicate).toHaveBeenCalledWith(1, 'a', obj)
  })

  it('narrows the type of the result with a type-guard predicate', () => {
    const obj: { a: number | string; b: number | string; c: number | string } = { a: 1, b: 'x', c: 3 }
    const result = filterObject(obj, (value, key, o): value is number => {
      return typeof value === 'number' && o[key] === value
    })
    expectTypeOf(result).toEqualTypeOf<Partial<Record<'a' | 'b' | 'c', number>>>()
    expect(result).toEqual({ a: 1, c: 3 })
  })

  it('keeps the type of the object as the result with a boolean predicate', () => {
    const obj = { a: 1, b: 2 }
    const result = filterObject(obj, (value) => {
      return value > 1
    })
    expectTypeOf(result).toEqualTypeOf<{ a: number; b: number }>()
    expect(result).toEqual({ b: 2 })
  })
})
