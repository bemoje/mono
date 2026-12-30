import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matHas } from '../src/matHas'

describe(matHas.name, () => {
  const matrix = frozenMatrix([
    [1, 2, 3],
    [4, 5, 6],
  ])

  it('should be true for the first and the last position', () => {
    expect(matHas(matrix, 0, 0)).toBe(true)
    expect(matHas(matrix, 1, 2)).toBe(true)
  })

  it('should be false for a row or column that is negative, one past the last or not an integer', () => {
    for (const row of indexesNotThere(2)) {
      expect(matHas(matrix, row, 0)).toBe(false)
    }
    for (const col of indexesNotThere(3)) {
      expect(matHas(matrix, 0, col)).toBe(false)
    }
  })

  it('should not change the matrix it is given', () => {
    expect(matHas(matrix, 0, 1)).toBe(true)
  })
})
