import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { sharesRow } from './helpers/sharesRow'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matMapCol } from '../src/matMapCol'

describe(matMapCol.name, () => {
  const matrix = frozenMatrix([
    [1, 2, 3],
    [4, 5, 6],
  ])
  const double = (value: number) => {
    return value * 2
  }

  it('should replace only the values of the column', () => {
    expect(matMapCol(matrix, 2, double)).toStrictEqual([
      [1, 2, 6],
      [4, 5, 12],
    ])
  })

  it('should give the callback value and row', () => {
    const callback = vi.fn(() => {
      return 0
    })
    matMapCol(matrix, 2, callback)
    expect(callback.mock.calls).toStrictEqual([
      [3, 0],
      [6, 1],
    ])
  })

  it('should throw a RangeError that names a column that is not there: negative, one past the last, not an integer', () => {
    for (const col of indexesNotThere(3)) {
      expectRangeError(() => {
        return matMapCol(matrix, col, double)
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    expect(sharesRow(matMapCol(matrix, 0, double), matrix)).toBe(false)
  })
})
