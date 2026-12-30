import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { roundToNearest } from '../src/roundToNearest'

describe(roundToNearest.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(roundToNearest(111, 10), 110, 'tens')
      assert.strictEqual(roundToNearest(13, 3), 12, 'multiples of 3')
    }).not.toThrow()
  })

  it('should round numbers that are not whole', () => {
    expect(roundToNearest(1.5, 1)).toBe(2)
    expect(roundToNearest(1.3, 0.5)).toBe(1.5)
  })

  it('should give NaN for NaN and for a nearest of 0', () => {
    expect(roundToNearest(NaN, 1)).toBeNaN()
    expect(roundToNearest(5, 0)).toBeNaN()
  })

  it('should take two numbers and give a number', () => {
    expectTypeOf(roundToNearest).parameters.toEqualTypeOf<[number: number, nearest?: number]>()
    expectTypeOf(roundToNearest).returns.toEqualTypeOf<number>()
  })

  it('should round to the nearest specified number', () => {
    expect(roundToNearest(5, 2)).toBe(6)
    expect(roundToNearest(5, 3)).toBe(6)
    expect(roundToNearest(0, 2)).toBe(0)
    expect(roundToNearest(-5, 2)).toBe(-4)
    expect(roundToNearest(-5, 3)).toBe(-6)
  })
})
