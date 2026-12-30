import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matDotProduct } from '../src/matDotProduct'

describe(matDotProduct.name, () => {
  it('should return the matrix product', () => {
    const result = matDotProduct(
      [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      [
        [1, 2, 1],
        [2, 4, 6],
        [7, 2, 5],
      ]
    )
    expect(result).toStrictEqual([
      [26, 16, 28],
      [56, 40, 64],
      [86, 64, 100],
    ])
  })

  it('should return rows of the first by cols of the second for matrices that are not square', () => {
    const result = matDotProduct(
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      [
        [1, 0, 0, 1],
        [0, 1, 0, 1],
        [0, 0, 1, 1],
      ]
    )
    expect(result).toStrictEqual([
      [1, 2, 3, 6],
      [4, 5, 6, 15],
    ])
    expect(matDotProduct([[1, 2, 3]], [[4], [5], [6]])).toStrictEqual([[32]])
    expect(matDotProduct([[1], [2]], [[3, 4]])).toStrictEqual([
      [3, 4],
      [6, 8],
    ])
  })

  it('should throw a RangeError when the rows of the second are not as many as the cols of the first', () => {
    for (const other of [
      [[1], [2]],
      [[1], [2], [3], [4]],
    ]) {
      expectRangeError(() => {
        return matDotProduct([[1, 2, 3]], other)
      }, `to have 3 rows, got ${other.length}`)
    }
  })

  it('should not change either matrix, nor share a row with one', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    const identity = frozenMatrix([
      [1, 0],
      [0, 1],
    ])
    const result = matDotProduct(matrix, identity)
    expect(sharesRow(result, matrix)).toBe(false)
    expect(sharesRow(result, identity)).toBe(false)
  })
})
