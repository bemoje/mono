import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matAppendRow } from '../src/matAppendRow'

describe(matAppendRow.name, () => {
  it('should add the values as the last row', () => {
    const result = matAppendRow(
      [
        [1, 2],
        [3, 4],
      ],
      [5, 6]
    )
    expect(result).toStrictEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ])
  })

  it('should add a row of zeros when no values are given', () => {
    expect(matAppendRow([[1, 2]])).toStrictEqual([
      [1, 2],
      [0, 0],
    ])
  })

  it('should not keep the array given, so a later change of it does not change the matrix', () => {
    const values = [3, 4]
    const result = matAppendRow([[1, 2]], values)
    values[0] = 9
    expect(result).toStrictEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('should throw a RangeError for too few or too many values', () => {
    for (const values of [[1], [1, 2, 3]]) {
      expectRangeError(() => {
        return matAppendRow([[1, 2]], values)
      }, `the appended row to have length 2, got ${values.length}`)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matAppendRow(matrix), matrix)).toBe(false)
  })
})
