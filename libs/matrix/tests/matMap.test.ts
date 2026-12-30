import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matMap } from '../src/matMap'

describe(matMap.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
  ])
  const double = (value: number) => {
    return value * 2
  }

  it('should return what the callback returns for each value', () => {
    expect(matMap(matrix, double)).toStrictEqual([
      [2, 4],
      [6, 8],
    ])
  })

  it('should give the callback value, row and col, row by row', () => {
    const callback = vi.fn(() => {
      return 0
    })
    matMap(matrix, callback)
    expect(callback.mock.calls).toStrictEqual([
      [1, 0, 0],
      [2, 0, 1],
      [3, 1, 0],
      [4, 1, 1],
    ])
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    expect(sharesRow(matMap(matrix, double), matrix)).toBe(false)
  })
})
