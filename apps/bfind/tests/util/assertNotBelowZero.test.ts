import { assertNotBelowZero } from '../../src/util/assertNotBelowZero'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(assertNotBelowZero.name, () => {
  it('should take zero, a number above it, whole or not, and none', () => {
    for (const value of [0, 0.5, 3, Infinity, undefined]) {
      expect(() => {
        return assertNotBelowZero('--depth', value)
      }, String(value)).not.toThrow()
    }
  })

  it('should throw for a number below zero, naming the flag and the number', () => {
    expect(() => {
      return assertNotBelowZero('--depth', -0.5)
    }).toThrow('--depth takes no number below zero: Got `-0.5`.')
  })
})
