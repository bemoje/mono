import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matSubtractColBy } from '../src/matSubtractColBy'

describe(matSubtractColBy.name, () => {
  it('should subtract n from the values of the column only', () => {
    expect(
      matSubtractColBy(
        [
          [1, 2],
          [3, 4],
        ],
        0,
        1
      )
    ).toStrictEqual([
      [0, 2],
      [2, 4],
    ])
  })

  it('should throw a RangeError that names a column that is not there: negative, one past the last, not an integer', () => {
    const matrix = [
      [1, 2],
      [3, 4],
    ]
    for (const col of indexesNotThere(matrix[0].length)) {
      expectRangeError(() => {
        return matSubtractColBy(matrix, col, 1)
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matSubtractColBy(matrix, 0, 1), matrix)).toBe(false)
  })
})
