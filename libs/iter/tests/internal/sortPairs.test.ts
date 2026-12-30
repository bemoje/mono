import type { Pair } from '../../src/internal/Pair'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortPairs } from '../../src/internal/sortPairs'

const pairs: readonly Pair[] = [
  [2, 'b'],
  [3, 'a'],
  [1, 'c'],
]

describe(sortPairs.name, () => {
  it('should order the pairs by their keys or their values, by the comparator', () => {
    const descending = (a: number, b: number) => {
      return b - a
    }
    expect(sortPairs(pairs, 0, descending)).toEqual([
      [3, 'a'],
      [2, 'b'],
      [1, 'c'],
    ])
    const ascending = (a: string, b: string) => {
      return a.localeCompare(b)
    }
    expect(sortPairs(pairs, 1, ascending)).toEqual([
      [3, 'a'],
      [2, 'b'],
      [1, 'c'],
    ])
  })

  it('should order as toSorted does with no comparator, undefined last', () => {
    const values = [10, undefined, 9, 1, 'b', 'a', true, null, 'B', undefined]
    const byValue = sortPairs(values.entries(), 1)
    expect(
      byValue.map(([, value]) => {
        return value
      })
    ).toEqual(values.toSorted())
    const byKey = sortPairs(
      new Map(
        values.entries().map(([index, value]) => {
          return [value, index]
        })
      ),
      0
    )
    expect(
      byKey.map(([key]) => {
        return key
      })
    ).toEqual([...new Set(values)].toSorted())
  })

  it('should put undefined last by a comparator too, in the order it had, never handing it over', () => {
    const calls: unknown[] = []
    const ascending = (a: number, b: number) => {
      calls.push(a, b)
      return a - b
    }
    const withNone: Pair[] = [
      ['a', 3],
      ['b', undefined],
      ['c', 1],
      ['d', undefined],
    ]
    expect(sortPairs(withNone, 1, ascending)).toEqual([
      ['c', 1],
      ['a', 3],
      ['b', undefined],
      ['d', undefined],
    ])
    expect(calls).not.toContain(undefined)
  })

  it('should keep the order of pairs that compare the same', () => {
    const same: Pair[] = [
      ['b', 1],
      ['a', '1'],
      ['c', 1],
    ]
    expect(sortPairs(same, 1)).toEqual(same)
    expect(
      sortPairs(same, 1, () => {
        return 0
      })
    ).toEqual(same)
  })

  it('should give a new array and leave the input unchanged', () => {
    const input = [...pairs]
    expect(sortPairs(input, 0)).not.toBe(input)
    expect(
      sortPairs(input, 0, () => {
        return 0
      })
    ).not.toBe(input)
    expect(input).toEqual(pairs)
  })

  it('should give nothing for no pairs', () => {
    expect(sortPairs([], 0)).toEqual([])
  })

  it('should take the side of the key or the value only', () => {
    expectTypeOf(sortPairs).parameter(1).toEqualTypeOf<0 | 1>()
    expectTypeOf(sortPairs).returns.toEqualTypeOf<Pair[]>()
  })
})
