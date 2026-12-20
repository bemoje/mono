import { expect } from 'vitest'
import { assertConcurrency } from './assertConcurrency'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(assertConcurrency.name, () => {
  it('should take undefined and a whole number above 0', () => {
    expect(() => {
      return assertConcurrency(undefined)
    }).not.toThrow()
    expect(() => {
      return assertConcurrency(1)
    }).not.toThrow()
    expect(() => {
      return assertConcurrency(8)
    }).not.toThrow()
  })
  it('should throw a RangeError on 0, a negative, a fraction, NaN and Infinity', () => {
    for (const concurrency of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => {
        return assertConcurrency(concurrency)
      }).toThrow(RangeError)
    }
    expect(() => {
      return assertConcurrency(0)
    }).toThrow('concurrency must be a whole number above 0, got 0')
  })
})
