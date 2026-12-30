import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matAddRowBy } from '../src/matAddRowBy'

describe(matAddRowBy.name, () => {
  it('should add n to the values of the row only', () => {
    expect(
      matAddRowBy(
        [
          [1, 2],
          [3, 4],
          [5, 6],
        ],
        2,
        1
      )
    ).toStrictEqual([
      [1, 2],
      [3, 4],
      [6, 7],
    ])
  })

  it('should throw a RangeError that names a row that is not there: negative, one past the last, not an integer', () => {
    const matrix = [
      [1, 2],
      [3, 4],
      [5, 6],
    ]
    for (const row of indexesNotThere(matrix.length)) {
      expectRangeError(() => {
        return matAddRowBy(matrix, row, 1)
      }, `no row ${row} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
      [5, 6],
    ])
    expect(sharesRow(matAddRowBy(matrix, 2, 1), matrix)).toBe(false)
  })
})
