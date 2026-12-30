import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matMultiplyBy } from '../src/matMultiplyBy'

describe(matMultiplyBy.name, () => {
  it('should multiply every value by n', () => {
    expect(
      matMultiplyBy(
        [
          [1, 2],
          [3, 4],
        ],
        2
      )
    ).toStrictEqual([
      [2, 4],
      [6, 8],
    ])
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matMultiplyBy(matrix, 2), matrix)).toBe(false)
  })
})
