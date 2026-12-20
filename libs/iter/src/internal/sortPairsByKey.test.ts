import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { sortPairsByKey } from './sortPairsByKey'

describe(sortPairsByKey.name, () => {
  it('should give the pairs ordered by their keys, by the comparator', () => {
    const pairs: [number, string][] = [
      [2, 'a'],
      [3, 'b'],
      [1, 'c'],
    ]
    expect(
      sortPairsByKey(pairs, (x, y) => {
        return y - x
      })
    ).toEqual([
      [3, 'b'],
      [2, 'a'],
      [1, 'c'],
    ])
  })
  it('should order the keys as toSorted does with no comparator', () => {
    const pairs: [number | undefined, string][] = [
      [10, 'a'],
      [undefined, 'b'],
      [9, 'c'],
      [1, 'd'],
    ]
    expect(sortPairsByKey(pairs)).toEqual([
      [1, 'd'],
      [10, 'a'],
      [9, 'c'],
      [undefined, 'b'],
    ])
  })
  it('should give a new array and leave the input unchanged', () => {
    const pairs: [number, string][] = [
      [2, 'a'],
      [1, 'b'],
    ]
    expect(sortPairsByKey(pairs)).not.toBe(pairs)
    expect(pairs).toEqual([
      [2, 'a'],
      [1, 'b'],
    ])
  })
})
