import { frozenMatrix } from './helpers/frozenMatrix'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matIsScalarMatrix } from '../src/matIsScalarMatrix'

describe(matIsScalarMatrix.name, () => {
  it('should be true for one value on the diagonal and zeros elsewhere: one by one, identity, all zeros', () => {
    const scalarMatrices = [
      [[0]],
      [[7]],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [0, 0],
        [0, 0],
      ],
      [
        [5, 0],
        [0, 5],
      ],
    ]
    for (const matrix of scalarMatrices) {
      expect(matIsScalarMatrix(matrix)).toBe(true)
    }
  })

  it('should be false for a value off the diagonal that is not zero, as in [[2, 5], [7, 2]]', () => {
    expect(
      matIsScalarMatrix([
        [2, 5],
        [7, 2],
      ])
    ).toBe(false)
    expect(
      matIsScalarMatrix([
        [2, 0],
        [7, 2],
      ])
    ).toBe(false)
  })

  it('should be false for diagonal values that differ', () => {
    expect(
      matIsScalarMatrix([
        [1, 0],
        [0, 0],
      ])
    ).toBe(false)
  })

  it('should be false for a matrix that is not square', () => {
    expect(matIsScalarMatrix([[0, 0]])).toBe(false)
    expect(matIsScalarMatrix([[0], [0]])).toBe(false)
  })

  it('should not change the matrix it is given', () => {
    expect(matIsScalarMatrix(frozenMatrix([[1]]))).toBe(true)
  })
})
