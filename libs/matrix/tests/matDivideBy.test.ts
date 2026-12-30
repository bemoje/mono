import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matDivideBy } from '../src/matDivideBy'

describe(matDivideBy.name, () => {
  it('should divide every value by n', () => {
    expect(
      matDivideBy(
        [
          [2, 4],
          [6, 8],
        ],
        2
      )
    ).toStrictEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [2, 4],
      [6, 8],
    ])
    expect(sharesRow(matDivideBy(matrix, 2), matrix)).toBe(false)
  })
})
