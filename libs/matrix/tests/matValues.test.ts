import { frozenMatrix } from './helpers/frozenMatrix'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matValues } from '../src/matValues'

describe(matValues.name, () => {
  const matrix = frozenMatrix([
    [1, 2],
    [3, 4],
  ])

  it('should yield the values row by row', () => {
    expect([...matValues(matrix)]).toStrictEqual([1, 2, 3, 4])
  })

  it('should not change the matrix it is given', () => {
    const values = matValues(matrix)
    expect(values.next().value).toBe(1)
  })
})
