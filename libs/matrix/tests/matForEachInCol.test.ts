import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matForEachInCol } from '../src/matForEachInCol'

describe(matForEachInCol.name, () => {
  const matrix = frozenMatrix([
    [1, 2, 3],
    [4, 5, 6],
  ])

  it('should call the callback with value and row for each value of the column', () => {
    const callback = vi.fn()
    matForEachInCol(matrix, 2, callback)
    expect(callback.mock.calls).toStrictEqual([
      [3, 0],
      [6, 1],
    ])
  })

  it('should stop when the callback returns false', () => {
    const callback = vi.fn(() => {
      return false
    })
    matForEachInCol(matrix, 0, callback)
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('should throw a RangeError that names a column that is not there: negative, one past the last, not an integer', () => {
    for (const col of indexesNotThere(3)) {
      expectRangeError(() => {
        return matForEachInCol(matrix, col, () => {})
      }, `no column ${col} `)
    }
  })

  it('should not change the matrix it is given', () => {
    expect(() => {
      return matForEachInCol(matrix, 0, () => {})
    }).not.toThrow()
  })
})
