import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { roundWith } from '../src/roundWith'

describe(roundWith.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(roundWith(1.2345, 2), 1.23, 'Math.round by default')
      assert.strictEqual(roundWith(1.2345, 2, Math.ceil), 1.24, 'another way to round')
    }).not.toThrow()
  })

  it('should give NaN for a number that is not finite', () => {
    for (const number of [NaN, Infinity, -Infinity]) {
      expect(roundWith(number, 1), String(number)).toBeNaN()
    }
  })

  it('should give a number back as it is when it is too large to have decimals at the precision', () => {
    for (const number of [1e308, -1e308, Number.MAX_VALUE, -Number.MAX_VALUE]) {
      expect(roundWith(number, 2), String(number)).toBe(number)
    }
    expect(roundWith(1.5, 400)).toBe(1.5)
  })

  it('should give a number back as it is when the rounded one would be too large', () => {
    expect(roundWith(Number.MAX_VALUE, -308)).toBe(Number.MAX_VALUE)
    expect(roundWith(-Number.MAX_VALUE, -308)).toBe(-Number.MAX_VALUE)
  })

  it('should round the largest numbers whose shift and result still fit', () => {
    expect(roundWith(1.25e306, 2)).toBe(1.25e306)
    expect(roundWith(1.4e308, -308)).toBe(1e308)
  })

  it('should give NaN for a precision that is not a whole number', () => {
    for (const precision of [NaN, Infinity, 1.5]) {
      expect(roundWith(1.25, precision), String(precision)).toBeNaN()
    }
  })

  it('should take a number, a precision and a way to round, and give a number', () => {
    expectTypeOf(roundWith).parameters.toEqualTypeOf<
      [number: number, precision: number, round?: (n: number) => number]
    >()
    expectTypeOf(roundWith).returns.toEqualTypeOf<number>()
  })

  it('should round a number to a given precision', () => {
    expect(roundWith(1.2345, 2)).toEqual(1.23)
    expect(roundWith(1.2345, 3)).toEqual(1.235)
    expect(roundWith(1.2345, 0)).toEqual(1)
  })

  it('should round a number using a custom rounding function', () => {
    expect(roundWith(1.2345, 2, Math.floor)).toEqual(1.23)
    expect(roundWith(1.2345, 2, Math.ceil)).toEqual(1.24)
  })

  it('should round a negative number', () => {
    expect(roundWith(-1.2345, 2)).toEqual(-1.23)
    expect(roundWith(-1.2345, 3)).toEqual(-1.234)
  })

  it('should handle zero precision', () => {
    expect(roundWith(1.2345, 0)).toEqual(1)
    expect(roundWith(1.5, 0)).toEqual(2)
  })

  it('should handle negative precision', () => {
    expect(roundWith(123.45, -1)).toEqual(120)
    expect(roundWith(123.45, -2)).toEqual(100)
  })
})
