import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matSwapCols } from '../src/matSwapCols'

describe(matSwapCols.name, () => {
  const matrix = frozenMatrix([
    [1, 2, 3],
    [4, 5, 6],
  ])

  it('should swap the two columns', () => {
    expect(matSwapCols(matrix, 0, 2)).toStrictEqual([
      [3, 2, 1],
      [6, 5, 4],
    ])
  })

  it('should return an equal copy for a column swapped with itself', () => {
    const result = matSwapCols(matrix, 1, 1)
    expect(result).toStrictEqual(matrix)
    expect(result).not.toBe(matrix)
  })

  it('should throw a RangeError for either column that is not there', () => {
    for (const col of indexesNotThere(3)) {
      expectRangeError(() => {
        return matSwapCols(matrix, col, 0)
      }, `no column ${col} `)
      expectRangeError(() => {
        return matSwapCols(matrix, 0, col)
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    expect(sharesRow(matSwapCols(matrix, 0, 1), matrix)).toBe(false)
  })
})
