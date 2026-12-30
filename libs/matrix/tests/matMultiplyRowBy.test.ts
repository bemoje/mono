import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matMultiplyRowBy } from '../src/matMultiplyRowBy'

describe(matMultiplyRowBy.name, () => {
  it('should multiply only the values of the row by n', () => {
    expect(
      matMultiplyRowBy(
        [
          [1, 2],
          [3, 4],
        ],
        0,
        2
      )
    ).toStrictEqual([
      [2, 4],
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
        return matMultiplyRowBy(matrix, row, 2)
      }, `no row ${row} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matMultiplyRowBy(matrix, 0, 2), matrix)).toBe(false)
  })
})
