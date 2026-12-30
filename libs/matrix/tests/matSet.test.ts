import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matSet } from '../src/matSet'

describe(matSet.name, () => {
  const matrix = frozenMatrix([
    [0, 0],
    [0, 0],
    [0, 0],
  ])

  it('should return a copy with the value at the position', () => {
    expect(matSet(matrix, 0, 0, 1)).toStrictEqual([
      [1, 0],
      [0, 0],
      [0, 0],
    ])
    expect(matSet(matrix, 2, 1, 2)).toStrictEqual([
      [0, 0],
      [0, 0],
      [0, 2],
    ])
  })

  it('should throw a RangeError that names a row that is not there: negative, one past the last, not an integer', () => {
    for (const row of indexesNotThere(3)) {
      expectRangeError(() => {
        return matSet(matrix, row, 0, 1)
      }, `no row ${row} `)
    }
  })

  it('should throw a RangeError that names a column that is not there: negative, one past the last, not an integer', () => {
    for (const col of indexesNotThere(2)) {
      expectRangeError(() => {
        return matSet(matrix, 0, col, 1)
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    expect(sharesRow(matSet(matrix, 1, 1, 1), matrix)).toBe(false)
  })
})
