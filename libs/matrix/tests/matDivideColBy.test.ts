import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matDivideColBy } from '../src/matDivideColBy'

describe(matDivideColBy.name, () => {
  it('should divide only the values of the column by n', () => {
    expect(
      matDivideColBy(
        [
          [2, 3],
          [4, 5],
        ],
        0,
        2
      )
    ).toStrictEqual([
      [1, 3],
      [2, 5],
    ])
  })

  it('should throw a RangeError that names a column that is not there: negative, one past the last, not an integer', () => {
    const matrix = [
      [2, 3],
      [4, 5],
    ]
    for (const col of indexesNotThere(matrix[0].length)) {
      expectRangeError(() => {
        return matDivideColBy(matrix, col, 2)
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [2, 3],
      [4, 5],
    ])
    expect(sharesRow(matDivideColBy(matrix, 0, 2), matrix)).toBe(false)
  })
})
