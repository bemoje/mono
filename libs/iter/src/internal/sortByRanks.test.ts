import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { sortByRanks } from './sortByRanks'

describe(sortByRanks.name, () => {
  it('should order the values by the strings of their ranks with no order, as toSorted does', () => {
    expect(sortByRanks(['a', 'b', 'c'], ['y', 'z', 'x'])).toEqual(['c', 'a', 'b'])
    expect(sortByRanks(['a', 'b', 'c'], [10, 9, 100])).toEqual(['a', 'c', 'b'])
  })
  it('should order the values as the order says', () => {
    expect(sortByRanks(['a', 'b', 'c'], [10, 9, 100], { numeric: true })).toEqual(['b', 'a', 'c'])
    expect(sortByRanks(['a', 'b', 'c'], [3n, 1n, 2n], { numeric: true })).toEqual(['b', 'c', 'a'])
    expect(sortByRanks(['a', 'b', 'c'], [new Date(30), new Date(10), new Date(20)], { numeric: true })).toEqual([
      'b',
      'c',
      'a',
    ])
    expect(sortByRanks(['a', 'b'], ['file10', 'file2'], { natural: true })).toEqual(['b', 'a'])
    expect(sortByRanks(['a', 'b', 'c'], [1, 3, 2], { descending: true })).toEqual(['b', 'c', 'a'])
  })
  it('should keep equal elements in their order', () => {
    expect(sortByRanks(['a', 'b', 'c', 'd'], [1, 0, 1, 0])).toEqual(['b', 'd', 'a', 'c'])
  })
  it('should put NaN ranks and invalid Dates last when numeric', () => {
    expect(sortByRanks(['a', 'b', 'c', 'd'], [Number.NaN, 2, Number.NaN, 1], { numeric: true })).toEqual([
      'd',
      'b',
      'a',
      'c',
    ])
    expect(
      sortByRanks(['a', 'b', 'c'], [new Date(Number.NaN), new Date(20), new Date(10)], { numeric: true })
    ).toEqual(['c', 'b', 'a'])
  })
  it('should put a hole last, as undefined, keeping the length, as toSorted does', () => {
    const values: number[] = []
    values[1] = 3
    values[3] = 1
    values.length = 5
    const ranks: number[] = []
    ranks[1] = 3
    ranks[3] = 1
    ranks.length = 5
    const sorted = sortByRanks(values, ranks)
    expect(sorted).toEqual([1, 3, undefined, undefined, undefined])
    expect(Object.keys(sorted)).toHaveLength(5)
    expect(sorted).toEqual(values.toSorted())
  })
  it('should give a new array and leave the input unchanged', () => {
    const values = ['b', 'a']
    const ranks = [2, 1]
    const result = sortByRanks(values, ranks)
    expect(result).toEqual(['a', 'b'])
    expect(result).not.toBe(values)
    expect(values).toEqual(['b', 'a'])
    expect(ranks).toEqual([2, 1])
    const one = ['a']
    expect(sortByRanks(one, [1])).not.toBe(one)
  })
})
