import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { arrayOf } from './arrayOf'

describe(arrayOf.name, () => {
  it('should give an array as it is, a hole kept, and any other iterable as a new array', () => {
    const sparse: number[] = []
    sparse[1] = 1
    expect(arrayOf(sparse)).toBe(sparse)
    expect(arrayOf(new Set([1, 2]))).toEqual([1, 2])
  })
})
