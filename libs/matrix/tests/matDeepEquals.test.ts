import { frozenMatrix } from './helpers/frozenMatrix'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matDeepEquals } from '../src/matDeepEquals'

describe(matDeepEquals.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
  ])

  it('should be true for the same dimensions and values', () => {
    expect(
      matDeepEquals(matrix, [
        [1, 2],
        [3, 4],
      ])
    ).toBe(true)
  })

  it('should be false for one value that differs', () => {
    expect(
      matDeepEquals(matrix, [
        [1, 2],
        [3, 0],
      ])
    ).toBe(false)
  })

  it('should be false for a larger matrix that starts with the same values, in rows or in cols', () => {
    const moreRows = [
      [1, 2],
      [3, 4],
      [5, 6],
    ]
    const moreCols = [
      [1, 2, 5],
      [3, 4, 6],
    ]
    expect(matDeepEquals(matrix, moreRows)).toBe(false)
    expect(matDeepEquals(matrix, moreCols)).toBe(false)
  })

  it('should be false for a smaller matrix', () => {
    expect(matDeepEquals(matrix, [[1, 2]])).toBe(false)
    expect(matDeepEquals(matrix, [[1], [3]])).toBe(false)
  })

  it('should be false when a later row is longer or shorter, in the first or in the second', () => {
    for (const ragged of [
      [[1, 2], [3]],
      [
        [1, 2],
        [3, 4, 5],
      ],
    ]) {
      expect(matDeepEquals(ragged, matrix)).toBe(false)
      expect(matDeepEquals(matrix, ragged)).toBe(false)
    }
  })

  it('should be true for 0 and -0, and false for NaN and NaN', () => {
    expect(matDeepEquals([[0]], [[-0]])).toBe(true)
    expect(matDeepEquals([[Number.NaN]], [[Number.NaN]])).toBe(false)
  })

  it('should be false for an array with no rows and a matrix, either way round', () => {
    expect(matDeepEquals([], matrix)).toBe(false)
    expect(matDeepEquals(matrix, [])).toBe(false)
    expect(matDeepEquals([], [])).toBe(true)
  })

  it('should not change either matrix', () => {
    expect(matDeepEquals(matrix, frozenMatrix([[1]]))).toBe(false)
    expect(matDeepEquals(matrix, matrix)).toBe(true)
  })
})
