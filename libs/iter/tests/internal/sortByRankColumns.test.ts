import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { rankColumnOf } from '../../src/internal/rankColumnOf'
import { sortByRankColumns } from '../../src/internal/sortByRankColumns'

describe(sortByRankColumns.name, () => {
  it('should order the values by one column', () => {
    expect(sortByRankColumns(['a', 'b', 'c'], [rankColumnOf([3, 1, 2])])).toEqual(['b', 'c', 'a'])
  })
  it('should order by the next column where a column ranks two values the same', () => {
    const values = ['a', 'b', 'c', 'd']
    const columns = [rankColumnOf([2, 1, 2, 1]), rankColumnOf(['y', 'z', 'x', 'w'])]
    expect(sortByRankColumns(values, columns)).toEqual(['d', 'b', 'c', 'a'])
  })
  it('should not look at a later column where an earlier one decides', () => {
    const columns = [rankColumnOf([1, 2]), rankColumnOf([2, 1])]
    expect(sortByRankColumns(['a', 'b'], columns)).toEqual(['a', 'b'])
  })
  it('should compare each column as it says', () => {
    const values = ['a', 'b', 'c']
    const columns = [
      rankColumnOf([1, 1, 2], { descending: true }),
      rankColumnOf(['x10', 'x9', 'x1'], { natural: true }),
    ]
    expect(sortByRankColumns(values, columns)).toEqual(['c', 'b', 'a'])
  })
  it('should keep the order of values that every column ranks the same', () => {
    const columns = [rankColumnOf([1, 1, 1]), rankColumnOf(['x', 'x', 'x'])]
    expect(sortByRankColumns(['c', 'a', 'b'], columns)).toEqual(['c', 'a', 'b'])
  })
  it('should keep the order with no column', () => {
    expect(sortByRankColumns(['b', 'a'], [])).toEqual(['b', 'a'])
  })
  it('should put a hole last, as undefined, keeping the length', () => {
    const values: number[] = []
    values[1] = 3
    values[3] = 1
    values.length = 5
    const ranks: number[] = []
    ranks[1] = 3
    ranks[3] = 1
    ranks.length = 5
    const sorted = sortByRankColumns(values, [rankColumnOf(ranks, { descending: true })])
    expect(sorted).toEqual([3, 1, undefined, undefined, undefined])
    expect(Object.keys(sorted)).toHaveLength(5)
  })
  it('should give a new array and leave the input unchanged', () => {
    const values = ['b', 'a']
    const result = sortByRankColumns(values, [rankColumnOf([2, 1])])
    expect(result).toEqual(['a', 'b'])
    expect(result).not.toBe(values)
    expect(values).toEqual(['b', 'a'])
  })
})
