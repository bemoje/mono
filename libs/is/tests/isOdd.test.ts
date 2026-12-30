import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isOdd } from '../src/isOdd'
import { it } from 'vitest'

describe(isOdd.name, () => {
  it('should return true for odd integers', () => {
    expect(isOdd(-21)).toBe(true)
    expect(isOdd(-3)).toBe(true)
    expect(isOdd(-1)).toBe(true)
    expect(isOdd(1)).toBe(true)
    expect(isOdd(21)).toBe(true)
    expect(isOdd(Number.MAX_SAFE_INTEGER)).toBe(true)
    expect(isOdd(Number.MIN_SAFE_INTEGER)).toBe(true)
  })

  it('should return false for even integers', () => {
    expect(isOdd(-22)).toBe(false)
    expect(isOdd(-2)).toBe(false)
    expect(isOdd(-0)).toBe(false)
    expect(isOdd(0)).toBe(false)
    expect(isOdd(2)).toBe(false)
    expect(isOdd(22)).toBe(false)
    expect(isOdd(Number.MAX_SAFE_INTEGER - 1)).toBe(false)
  })

  it('should return false for numbers that are no integer', () => {
    expect(isOdd(2.5)).toBe(false)
    expect(isOdd(1.5)).toBe(false)
    expect(isOdd(-1.5)).toBe(false)
    expect(isOdd(NaN)).toBe(false)
    expect(isOdd(Infinity)).toBe(false)
    expect(isOdd(-Infinity)).toBe(false)
  })

  it('should take a number and return a boolean', () => {
    expectTypeOf(isOdd).parameter(0).toEqualTypeOf<number>()
    expectTypeOf(isOdd).returns.toEqualTypeOf<boolean>()
  })
})
