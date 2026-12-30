import { frozenMatrix } from './helpers/frozenMatrix'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matIsZeroMatrix } from '../src/matIsZeroMatrix'

describe(matIsZeroMatrix.name, () => {
  it('should be true for only zeros', () => {
    expect(matIsZeroMatrix([[0]])).toBe(true)
    expect(
      matIsZeroMatrix([
        [0, 0],
        [0, -0],
        [0, 0],
      ])
    ).toBe(true)
  })

  it('should be false for one value that is not zero', () => {
    expect(
      matIsZeroMatrix([
        [0, 0],
        [0, 1],
      ])
    ).toBe(false)
  })

  it('should not change the matrix it is given', () => {
    expect(matIsZeroMatrix(frozenMatrix([[0]]))).toBe(true)
  })
})
