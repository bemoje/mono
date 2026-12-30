import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matDivideRowBy } from '../src/matDivideRowBy'

describe(matDivideRowBy.name, () => {
  it('should divide only the values of the row by n', () => {
    expect(
      matDivideRowBy(
        [
          [2, 4],
          [3, 4],
        ],
        0,
        2
      )
    ).toStrictEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('should throw a RangeError that names a row that is not there: negative, one past the last, not an integer', () => {
    const matrix = [
      [2, 4],
      [3, 4],
    ]
    for (const row of indexesNotThere(matrix.length)) {
      expectRangeError(() => {
        return matDivideRowBy(matrix, row, 2)
      }, `no row ${row} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [2, 4],
      [3, 4],
    ])
    expect(sharesRow(matDivideRowBy(matrix, 0, 2), matrix)).toBe(false)
  })
})
