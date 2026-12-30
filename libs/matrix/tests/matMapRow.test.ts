import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matMapRow } from '../src/matMapRow'

describe(matMapRow.name, () => {
  const matrix = frozenMatrix([
    [1, 2, 3],
    [4, 5, 6],
  ])
  const double = (value: number) => {
    return value * 2
  }

  it('should replace only the values of the row', () => {
    expect(matMapRow(matrix, 1, double)).toStrictEqual([
      [1, 2, 3],
      [8, 10, 12],
    ])
  })

  it('should give the callback value and col', () => {
    const callback = vi.fn(() => {
      return 0
    })
    matMapRow(matrix, 1, callback)
    expect(callback.mock.calls).toStrictEqual([
      [4, 0],
      [5, 1],
      [6, 2],
    ])
  })

  it('should throw a RangeError that names a row that is not there: negative, one past the last, not an integer', () => {
    for (const row of indexesNotThere(2)) {
      expectRangeError(() => {
        return matMapRow(matrix, row, double)
      }, `no row ${row} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    expect(sharesRow(matMapRow(matrix, 0, double), matrix)).toBe(false)
  })
})
