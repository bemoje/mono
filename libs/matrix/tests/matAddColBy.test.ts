import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matAddColBy } from '../src/matAddColBy'

describe(matAddColBy.name, () => {
  it('should add n to the values of the column only', () => {
    expect(
      matAddColBy(
        [
          [1, 2, 3],
          [4, 5, 6],
        ],
        2,
        1
      )
    ).toStrictEqual([
      [1, 2, 4],
      [4, 5, 7],
    ])
  })

  it('should throw a RangeError that names a column that is not there: negative, one past the last, not an integer', () => {
    const matrix = [
      [1, 2, 3],
      [4, 5, 6],
    ]
    for (const col of indexesNotThere(matrix[0].length)) {
      expectRangeError(() => {
        return matAddColBy(matrix, col, 1)
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2, 3],
      [4, 5, 6],
    ])
    expect(sharesRow(matAddColBy(matrix, 2, 1), matrix)).toBe(false)
  })
})
