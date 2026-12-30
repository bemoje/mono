import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { roundUp } from '../src/roundUp'

describe(roundUp.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(roundUp(1.2345, 2), 1.24, 'two decimals')
      assert.strictEqual(roundUp(1.2345), 2, 'whole')
    }).not.toThrow()
  })

  it('correctly rounds up number', () => {
    expect(roundUp(-1.1)).toBe(-1)
    expect(roundUp(-0.1)).toBe(0)
    expect(roundUp(0)).toBe(0)
    expect(roundUp(0.1)).toBe(1)
    expect(roundUp(1.9)).toBe(2)
  })

  it('should give NaN for a number that is not finite', () => {
    for (const number of [NaN, Infinity, -Infinity]) {
      expect(roundUp(number), String(number)).toBeNaN()
    }
  })

  it('should give a number back as it is when the shift or the result would be too large', () => {
    expect(roundUp(1e308, 2)).toBe(1e308)
    expect(roundUp(-1e308, 2)).toBe(-1e308)
    expect(roundUp(1.5e308, -308)).toBe(1.5e308)
  })

  it('should take a number and a precision, and give a number', () => {
    expectTypeOf(roundUp).parameters.toEqualTypeOf<[number: number, precision?: number]>()
    expectTypeOf(roundUp).returns.toEqualTypeOf<number>()
  })
})
