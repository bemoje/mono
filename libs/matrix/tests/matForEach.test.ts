import { frozenMatrix } from './helpers/frozenMatrix'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matForEach } from '../src/matForEach'

describe(matForEach.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
  ])
  const everyCall = [
    [1, 0, 0],
    [2, 0, 1],
    [3, 1, 0],
    [4, 1, 1],
  ]

  it('should call the callback with value, row and col, row by row', () => {
    const callback = vi.fn()
    matForEach(matrix, callback)
    expect(callback.mock.calls).toStrictEqual(everyCall)
  })

  it('should stop when the callback returns false, also within the first row', () => {
    for (const last of [1, 3]) {
      const callback = vi.fn((value: number) => {
        return value !== last
      })
      matForEach(matrix, callback)
      expect(callback).toHaveBeenCalledTimes(last)
    }
  })

  it('should go on when the callback returns true or nothing', () => {
    for (const returned of [true, undefined]) {
      const callback = vi.fn(() => {
        return returned
      })
      matForEach(matrix, callback)
      expect(callback).toHaveBeenCalledTimes(4)
    }
  })

  it('should not change the matrix it is given', () => {
    expect(() => {
      return matForEach(matrix, () => {})
    }).not.toThrow()
  })
})
