import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matSubtractRowBy } from '../src/matSubtractRowBy'

describe(matSubtractRowBy.name, () => {
  it('should subtract n from the values of the row only', () => {
    expect(
      matSubtractRowBy(
        [
          [1, 2],
          [3, 4],
        ],
        0,
        1
      )
    ).toStrictEqual([
      [0, 1],
      [3, 4],
    ])
  })

  it('should throw a RangeError that names a row that is not there: negative, one past the last, not an integer', () => {
    const matrix = [
      [1, 2],
      [3, 4],
    ]
    for (const row of indexesNotThere(matrix.length)) {
      expectRangeError(() => {
        return matSubtractRowBy(matrix, row, 1)
      }, `no row ${row} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matSubtractRowBy(matrix, 0, 1), matrix)).toBe(false)
  })
})
