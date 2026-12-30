import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matAppendCol } from '../src/matAppendCol'

describe(matAppendCol.name, () => {
  it('should add the values as the last column', () => {
    const result = matAppendCol(
      [
        [1, 2],
        [3, 4],
      ],
      [5, 6]
    )
    expect(result).toStrictEqual([
      [1, 2, 5],
      [3, 4, 6],
    ])
  })

  it('should add a column of zeros when no values are given', () => {
    const result = matAppendCol([
      [1, 2],
      [3, 4],
    ])
    expect(result).toStrictEqual([
      [1, 2, 0],
      [3, 4, 0],
    ])
  })

  it('should not change with a later change of the array given', () => {
    const values = [3]
    const result = matAppendCol([[1, 2]], values)
    values[0] = 9
    expect(result).toStrictEqual([[1, 2, 3]])
  })

  it('should throw a RangeError for too few or too many values', () => {
    for (const values of [[1], [1, 2, 3]]) {
      expectRangeError(() => {
        return matAppendCol(
          [
            [1, 2],
            [3, 4],
          ],
          values
        )
      }, `the appended column to have length 2, got ${values.length}`)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matAppendCol(matrix), matrix)).toBe(false)
  })
})
