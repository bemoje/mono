import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { roundDown } from '../src/roundDown'

describe(roundDown.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(roundDown(5.6789, 2), 5.67, 'two decimals')
      assert.strictEqual(roundDown(5.6789), 5, 'whole')
    }).not.toThrow()
  })

  it('correctly rounds down number', () => {
    expect(roundDown(-1.1)).toBe(-2)
    expect(roundDown(-0.1)).toBe(-1)
    expect(roundDown(0)).toBe(0)
    expect(roundDown(0.1)).toBe(0)
    expect(roundDown(1.9)).toBe(1)
  })

  it('should give NaN for a number that is not finite', () => {
    for (const number of [NaN, Infinity, -Infinity]) {
      expect(roundDown(number), String(number)).toBeNaN()
    }
  })

  it('should give a number back as it is when the shift or the result would be too large', () => {
    expect(roundDown(1e308, 2)).toBe(1e308)
    expect(roundDown(-1e308, 2)).toBe(-1e308)
    expect(roundDown(-1.5e308, -308)).toBe(-1.5e308)
  })

  it('should take a number and a precision, and give a number', () => {
    expectTypeOf(roundDown).parameters.toEqualTypeOf<[number: number, precision?: number]>()
    expectTypeOf(roundDown).returns.toEqualTypeOf<number>()
  })
})
