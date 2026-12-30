import { compareValues } from '../../src/internal/compareValues'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(compareValues.name, () => {
  it('should compare numbers and bigints by value', () => {
    expect(compareValues(2, 10)).toBe(-1)
    expect(compareValues(10, 2)).toBe(1)
    expect(compareValues(2, 2)).toBe(0)
    expect(compareValues(2n ** 64n, 2n ** 64n + 1n)).toBe(-1)
  })
  it('should compare strings by code unit', () => {
    expect(compareValues('B', 'a')).toBe(-1)
    expect(compareValues('10', '2')).toBe(-1)
    expect(compareValues('b', 'a')).toBe(1)
    expect(compareValues('a', 'a')).toBe(0)
  })
})
