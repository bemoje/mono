import { expectRangeError } from './helpers/expectRangeError'
import { frozenMatrix } from './helpers/frozenMatrix'
import { indexesNotThere } from './helpers/indexesNotThere'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matForEachInRow } from '../src/matForEachInRow'

describe(matForEachInRow.name, () => {
  const matrix = frozenMatrix([
    [1, 2, 3],
    [4, 5, 6],
  ])

  it('should call the callback with value and col for each value of the row', () => {
    const callback = vi.fn()
    matForEachInRow(matrix, 1, callback)
    expect(callback.mock.calls).toStrictEqual([
      [4, 0],
      [5, 1],
      [6, 2],
    ])
  })

  it('should stop when the callback returns false', () => {
    const callback = vi.fn(() => {
      return false
    })
    matForEachInRow(matrix, 0, callback)
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('should throw a RangeError that names a row that is not there: negative, one past the last, not an integer', () => {
    for (const row of indexesNotThere(2)) {
      expectRangeError(() => {
        return matForEachInRow(matrix, row, () => {})
      }, `no row ${row} `)
    }
  })

  it('should not change the matrix it is given', () => {
    expect(() => {
      return matForEachInRow(matrix, 0, () => {})
    }).not.toThrow()
  })
})
