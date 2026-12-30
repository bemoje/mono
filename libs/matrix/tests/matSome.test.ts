import { frozenMatrix } from './helpers/frozenMatrix'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matSome } from '../src/matSome'

describe(matSome.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
  ])

  it('should be true when the predicate holds for one value, and stop there', () => {
    const predicate = vi.fn((value: number) => {
      return value === 2
    })
    expect(matSome(matrix, predicate)).toBe(true)
    expect(predicate).toHaveBeenCalledTimes(2)
  })

  it('should be false when it holds for none', () => {
    expect(
      matSome(matrix, (value) => {
        return value === 5
      })
    ).toBe(false)
  })

  it('should give the predicate value, row and col', () => {
    const predicate = vi.fn(() => {
      return false
    })
    matSome(matrix, predicate)
    expect(predicate.mock.calls).toStrictEqual([
      [1, 0, 0],
      [2, 0, 1],
      [3, 1, 0],
      [4, 1, 1],
    ])
  })

  it('should not change the matrix it is given', () => {
    expect(
      matSome(matrix, (value) => {
        return value === 4
      })
    ).toBe(true)
  })
})
