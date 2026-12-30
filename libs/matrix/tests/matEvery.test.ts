import { frozenMatrix } from './helpers/frozenMatrix'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matEvery } from '../src/matEvery'

describe(matEvery.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
  ])

  it('should be true when the predicate holds for every value', () => {
    expect(
      matEvery(matrix, (value) => {
        return value > 0
      })
    ).toBe(true)
  })

  it('should be false when it does not for one, and stop there', () => {
    const predicate = vi.fn((value: number) => {
      return value !== 2
    })
    expect(matEvery(matrix, predicate)).toBe(false)
    expect(predicate).toHaveBeenCalledTimes(2)
  })

  it('should give the predicate value, row and col', () => {
    const predicate = vi.fn(() => {
      return true
    })
    matEvery(matrix, predicate)
    expect(predicate.mock.calls).toStrictEqual([
      [1, 0, 0],
      [2, 0, 1],
      [3, 1, 0],
      [4, 1, 1],
    ])
  })

  it('should not change the matrix it is given', () => {
    expect(
      matEvery(matrix, () => {
        return true
      })
    ).toBe(true)
  })
})
