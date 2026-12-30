import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matClone } from '../src/matClone'

describe(matClone.name, () => {
  it('should return an equal matrix that shares no array with the given one', () => {
    const matrix = [
      [1, 2],
      [3, 4],
    ]
    const clone = matClone(matrix)
    expect(clone).toStrictEqual(matrix)
    expect(clone).not.toBe(matrix)
    expect(sharesRow(clone, matrix)).toBe(false)
  })

  it('should not change the matrix it is given', () => {
    const matrix = frozenMatrix([[1, 2]])
    expect(matClone(matrix)).toStrictEqual([[1, 2]])
  })
})
