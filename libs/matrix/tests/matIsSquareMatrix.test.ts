import { frozenMatrix } from './helpers/frozenMatrix'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matIsSquareMatrix } from '../src/matIsSquareMatrix'

describe(matIsSquareMatrix.name, () => {
  it('should be true for as many rows as cols, also one by one', () => {
    expect(matIsSquareMatrix([[1]])).toBe(true)
    expect(
      matIsSquareMatrix([
        [1, 2],
        [3, 4],
      ])
    ).toBe(true)
  })

  it('should be false for more rows or more cols', () => {
    expect(matIsSquareMatrix([[1], [2]])).toBe(false)
    expect(matIsSquareMatrix([[1, 2]])).toBe(false)
  })

  it('should not change the matrix it is given', () => {
    expect(matIsSquareMatrix(frozenMatrix([[1]]))).toBe(true)
  })
})
