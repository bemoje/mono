import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { arrayOf } from '../../src/internal/arrayOf'

describe(arrayOf.name, () => {
  it('should give an array as it is, a hole kept, and any other iterable as a new array', () => {
    const sparse: number[] = []
    sparse[1] = 1
    expect(arrayOf(sparse)).toBe(sparse)
    expect(arrayOf(new Set([1, 2]))).toEqual([1, 2])
  })
  it('should give a string as the one value of an array', () => {
    const result = arrayOf('ab')
    expect(result).toEqual(['ab'])
    expectTypeOf(result).toEqualTypeOf<readonly string[]>()
  })
})
