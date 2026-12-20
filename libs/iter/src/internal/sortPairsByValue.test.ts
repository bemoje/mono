import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { sortPairsByValue } from './sortPairsByValue'

describe(sortPairsByValue.name, () => {
  it('should give the pairs ordered by their values, by the comparator', () => {
    const pairs: [string, number][] = [
      ['a', 2],
      ['b', 3],
      ['c', 1],
    ]
    expect(
      sortPairsByValue(pairs, (x, y) => {
        return y - x
      })
    ).toEqual([
      ['b', 3],
      ['a', 2],
      ['c', 1],
    ])
  })
  it('should order the values as toSorted does with no comparator', () => {
    const pairs: [string, number | undefined][] = [
      ['a', 10],
      ['b', undefined],
      ['c', 9],
      ['d', 1],
    ]
    expect(sortPairsByValue(pairs)).toEqual([
      ['d', 1],
      ['a', 10],
      ['c', 9],
      ['b', undefined],
    ])
  })
  it('should give a new array and leave the input unchanged', () => {
    const pairs: [string, number][] = [
      ['a', 2],
      ['b', 1],
    ]
    expect(sortPairsByValue(pairs)).not.toBe(pairs)
    expect(pairs).toEqual([
      ['a', 2],
      ['b', 1],
    ])
  })
})
