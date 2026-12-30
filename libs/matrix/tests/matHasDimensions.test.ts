import { frozenMatrix } from './helpers/frozenMatrix'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matHasDimensions } from '../src/matHasDimensions'

describe(matHasDimensions.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
    [5, 6],
  ])

  it('should be true for the rows and cols of the matrix', () => {
    expect(matHasDimensions(matrix, 3, 2)).toBe(true)
  })

  it('should be false for other rows, other cols or both swapped', () => {
    expect(matHasDimensions(matrix, 4, 2)).toBe(false)
    expect(matHasDimensions(matrix, 3, 3)).toBe(false)
    expect(matHasDimensions(matrix, 2, 3)).toBe(false)
  })

  it('should not change the matrix it is given', () => {
    expect(matHasDimensions(matrix, 1, 1)).toBe(false)
  })
})
