import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matSubtractBy } from '../src/matSubtractBy'

describe(matSubtractBy.name, () => {
  it('should subtract n from every value', () => {
    expect(
      matSubtractBy(
        [
          [1, 2],
          [3, 4],
        ],
        1
      )
    ).toStrictEqual([
      [0, 1],
      [2, 3],
    ])
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matSubtractBy(matrix, 1), matrix)).toBe(false)
  })
})
