import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isNumber } from '../isNumber'
import { it } from 'vitest'

describe(isNumber.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(isNumber(1), true)
      assert.strictEqual(isNumber('1'), false)
    }).not.toThrow()
  })

  it('should return true for every value of the type number', () => {
    expect(isNumber(NaN)).toBe(true)
    expect(isNumber(Infinity)).toBe(true)
    expect(isNumber(-0)).toBe(true)
  })

  it('should return false for what only looks like a number', () => {
    expect(isNumber(new Number(1))).toBe(false)
    expect(isNumber(1n)).toBe(false)
    expect(isNumber(null)).toBe(false)
    expect(isNumber(undefined)).toBe(false)
  })

  it('should take any value and return a boolean', () => {
    expectTypeOf(isNumber).parameter(0).toBeUnknown()
    expectTypeOf(isNumber).returns.toEqualTypeOf<boolean>()
  })
})
