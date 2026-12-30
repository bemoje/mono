import { expectRangeError } from './helpers/expectRangeError'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matFromIterable } from '../src/matFromIterable'

describe(matFromIterable.name, () => {
  it('should make a matrix of the rows of an array', () => {
    const rows = [
      [1, 2],
      [3, 4],
    ]
    expect(matFromIterable(rows)).toStrictEqual(rows)
  })

  it('should copy, so a later change of the given arrays does not change the matrix', () => {
    const rows = [[1, 2]]
    const matrix = matFromIterable(rows)
    rows[0][0] = 9
    rows.push([3, 4])
    expect(matrix).toStrictEqual([[1, 2]])
  })

  it('should read the outer iterable and each row once, as with generators', () => {
    function* values(first: number) {
      yield first
      yield first + 1
    }
    function* rows() {
      yield values(1)
      yield values(3)
    }
    expect(matFromIterable(rows())).toStrictEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('should throw a RangeError that names the row whose length differs, shorter or longer', () => {
    for (const last of [[5], [5, 6, 7]]) {
      expectRangeError(() => {
        return matFromIterable([[1, 2], [3, 4], last])
      }, `row 2 to have length 2, got ${last.length}`)
    }
  })

  it('should make two rows of the same array given twice', () => {
    const values = [1, 2]
    const [first, second] = matFromIterable([values, values])
    expect(sharesRow([first], [second, values])).toBe(false)
  })

  it('should throw a RangeError for no rows', () => {
    expectRangeError(() => {
      return matFromIterable([])
    }, 'the number of rows')
  })

  it('should throw a RangeError for rows with no columns', () => {
    expectRangeError(() => {
      return matFromIterable([[], []])
    }, 'the number of columns')
  })
})
