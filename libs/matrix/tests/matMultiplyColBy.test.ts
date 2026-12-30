import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matMultiplyColBy } from '../src/matMultiplyColBy'

describe(matMultiplyColBy.name, () => {
  it('should multiply only the values of the column by n', () => {
    expect(
      matMultiplyColBy(
        [
          [1, 2],
          [3, 4],
        ],
        0,
        2
      )
    ).toStrictEqual([
      [2, 2],
      [6, 4],
    ])
  })

  it('should throw a RangeError that names a column that is not there: negative, one past the last, not an integer', () => {
    const matrix = [
      [1, 2],
      [3, 4],
    ]
    for (const col of indexesNotThere(matrix[0].length)) {
      expectRangeError(() => {
        return matMultiplyColBy(matrix, col, 2)
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matMultiplyColBy(matrix, 0, 2), matrix)).toBe(false)
  })
})
