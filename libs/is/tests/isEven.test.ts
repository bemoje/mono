import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isEven } from '../src/isEven'
import { it } from 'vitest'

describe(isEven.name, () => {
  it('should return true for even integers', () => {
    expect(isEven(-22)).toBe(true)
    expect(isEven(-2)).toBe(true)
    expect(isEven(-0)).toBe(true)
    expect(isEven(0)).toBe(true)
    expect(isEven(2)).toBe(true)
    expect(isEven(22)).toBe(true)
    expect(isEven(Number.MAX_SAFE_INTEGER - 1)).toBe(true)
  })

  it('should return false for odd integers', () => {
    expect(isEven(-21)).toBe(false)
    expect(isEven(-3)).toBe(false)
    expect(isEven(-1)).toBe(false)
    expect(isEven(1)).toBe(false)
    expect(isEven(21)).toBe(false)
    expect(isEven(Number.MAX_SAFE_INTEGER)).toBe(false)
  })

  it('should return false for numbers that are no integer', () => {
    expect(isEven(2.5)).toBe(false)
    expect(isEven(1.5)).toBe(false)
    expect(isEven(-1.5)).toBe(false)
    expect(isEven(NaN)).toBe(false)
    expect(isEven(Infinity)).toBe(false)
    expect(isEven(-Infinity)).toBe(false)
  })

  it('should take a number and return a boolean', () => {
    expectTypeOf(isEven).parameter(0).toEqualTypeOf<number>()
    expectTypeOf(isEven).returns.toEqualTypeOf<boolean>()
  })
})
