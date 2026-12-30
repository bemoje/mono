import assert from 'node:assert'
import { countDecimals } from '../src/countDecimals'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(countDecimals.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(countDecimals(1.25), 2, 'decimals')
      assert.strictEqual(countDecimals(1.5e-7), 8, 'exponent form')
    }).not.toThrow()
  })

  it('should give 0 for a whole number', () => {
    for (const number of [0, -0, 1, -1234, 1e20]) {
      expect(countDecimals(number), String(number)).toBe(0)
    }
  })

  it('should count the decimals of a number written with a decimal point', () => {
    expect(countDecimals(0.1)).toBe(1)
    expect(countDecimals(1234.123456)).toBe(6)
    expect(countDecimals(2 / 6)).toBe(16)
  })

  it('should count the decimals of a negative number', () => {
    expect(countDecimals(-1.25)).toBe(2)
    expect(countDecimals(-1.5e-7)).toBe(8)
  })

  it('should count the decimals of a number that is written with an exponent', () => {
    expect(countDecimals(1e-7)).toBe(7)
    expect(countDecimals(1.5e-7)).toBe(8)
    expect(countDecimals(5e-324)).toBe(324)
  })

  it('should give 0 for a large number that is written with an exponent', () => {
    expect(countDecimals(1.5e21)).toBe(0)
    expect(countDecimals(1.25e300)).toBe(0)
    expect(countDecimals(1e21)).toBe(0)
  })

  it('should give 0 for a number that is not finite', () => {
    expect(countDecimals(NaN)).toBe(0)
    expect(countDecimals(Infinity)).toBe(0)
    expect(countDecimals(-Infinity)).toBe(0)
  })

  it('should take a number only, and give a number', () => {
    expectTypeOf(countDecimals).parameters.toEqualTypeOf<[number: number]>()
    expectTypeOf(countDecimals).returns.toEqualTypeOf<number>()
  })
})
