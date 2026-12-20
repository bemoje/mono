import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { it } from 'vitest'
import { sortByRanks } from './sortByRanks'

describe(sortByRanks.name, () => {
  it('should order the values by ranks of number, string, bigint and Date', () => {
    expect(sortByRanks(['a', 'b', 'c'], [3, 1, 2])).toEqual(['b', 'c', 'a'])
    expect(sortByRanks(['a', 'b', 'c'], ['y', 'z', 'x'])).toEqual(['c', 'a', 'b'])
    expect(sortByRanks(['a', 'b', 'c'], [3n, 1n, 2n])).toEqual(['b', 'c', 'a'])
    expect(sortByRanks(['a', 'b', 'c'], [new Date(30), new Date(10), new Date(20)])).toEqual(['b', 'c', 'a'])
  })
  it('should keep equal elements in their order', () => {
    expect(sortByRanks(['a', 'b', 'c', 'd'], [1, 0, 1, 0])).toEqual(['b', 'd', 'a', 'c'])
  })
  it('should compare bigint ranks exactly', () => {
    expect(sortByRanks(['a', 'b'], [2n ** 64n + 1n, 2n ** 64n])).toEqual(['b', 'a'])
  })
  it('should give a new array when it has one value or is sorted already', () => {
    const one = ['a']
    const sorted = ['a', 'b']
    expect(sortByRanks(one, [1])).not.toBe(one)
    expect(sortByRanks(sorted, [1, 2])).not.toBe(sorted)
  })
  it('should put NaN ranks and invalid Dates last', () => {
    expect(sortByRanks(['a', 'b', 'c', 'd'], [Number.NaN, 2, Number.NaN, 1])).toEqual(['d', 'b', 'a', 'c'])
    expect(sortByRanks(['a', 'b', 'c'], [new Date(Number.NaN), new Date(20), new Date(10)])).toEqual([
      'c',
      'b',
      'a',
    ])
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
  })
})
