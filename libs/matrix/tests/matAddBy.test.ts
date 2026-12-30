import { frozenMatrix } from './helpers/frozenMatrix'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matAddBy } from '../src/matAddBy'

describe(matAddBy.name, () => {
  it('should add n to every value', () => {
    expect(
      matAddBy(
        [
          [1, 2],
          [3, 4],
        ],
        1
      )
    ).toStrictEqual([
      [2, 3],
      [4, 5],
    ])
  })

  it('should not change the matrix it is given, nor share a row with it', () => {
    const matrix = frozenMatrix([
      [1, 2],
      [3, 4],
    ])
    expect(sharesRow(matAddBy(matrix, 1), matrix)).toBe(false)
  })
})
