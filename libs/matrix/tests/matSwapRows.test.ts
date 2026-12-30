import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matSwapRows } from '../src/matSwapRows'

describe(matSwapRows.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
    [5, 6],
  ])

  it('should swap the two rows', () => {
    expect(matSwapRows(matrix, 0, 2)).toStrictEqual([
      [5, 6],
      [3, 4],
      [1, 2],
    ])
  })

  it('should return an equal copy for a row swapped with itself', () => {
    const result = matSwapRows(matrix, 1, 1)
    expect(result).toStrictEqual(matrix)
    expect(result).not.toBe(matrix)
  })

  it('should throw a RangeError for either row that is not there', () => {
    for (const row of indexesNotThere(3)) {
      expectRangeError(() => {
        return matSwapRows(matrix, row, 0)
      }, `no row ${row} `)
      expectRangeError(() => {
        return matSwapRows(matrix, 0, row)
      }, `no row ${row} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    expect(sharesRow(matSwapRows(matrix, 0, 1), matrix)).toBe(false)
  })
})
