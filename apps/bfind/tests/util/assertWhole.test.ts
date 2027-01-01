import { assertWhole } from '../../src/util/assertWhole'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(assertWhole.name, () => {
  it('should take a whole number, and none', () => {
    for (const value of [0, 3, -3, undefined]) {
      expect(() => {
        return assertWhole('--depth', value)
      }, String(value)).not.toThrow()
    }
  })

  it('should throw for a number that is not whole, naming the flag and the number', () => {
    expect(() => {
      return assertWhole('--depth', 2.5)
    }).toThrow('--depth takes a whole number: Got `2.5`.')
  })
})
