import { frozenMatrix } from './helpers/frozenMatrix'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matForEachInDiagonal } from '../src/matForEachInDiagonal'

describe(matForEachInDiagonal.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
  ])

  it('should call the callback with value, row and col along the diagonal', () => {
    const callback = vi.fn()
    matForEachInDiagonal(matrix, callback)
    expect(callback.mock.calls).toStrictEqual([
      [1, 0, 0],
      [4, 1, 1],
    ])
  })

  it('should end at the shorter side of a matrix with more rows or more cols', () => {
    for (const oblong of [
      [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
      [
        [1, 2, 5],
        [3, 4, 6],
      ],
    ]) {
      const callback = vi.fn()
      matForEachInDiagonal(oblong, callback)
      expect(callback.mock.calls).toStrictEqual([
        [1, 0, 0],
        [4, 1, 1],
      ])
    }
  })

  it('should stop when the callback returns false', () => {
    const callback = vi.fn(() => {
      return false
    })
    matForEachInDiagonal(matrix, callback)
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('should not change the matrix it is given', () => {
    expect(() => {
      return matForEachInDiagonal(matrix, () => {})
    }).not.toThrow()
  })
})
