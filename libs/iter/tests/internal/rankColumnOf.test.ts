import type { SortOrder } from '../../src/types/SortOrder'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { rankColumnOf } from '../../src/internal/rankColumnOf'

/** The ranks in the order their column gives them. */
const sorted = (ranks: readonly unknown[], order?: SortOrder) => {
  return Array.from(ranks.keys())
    .sort(rankColumnOf(ranks, order))
    .map((position) => {
      return ranks[position]
    })
}

describe(rankColumnOf.name, () => {
  it('should compare by the strings of the ranks with no method, as toSorted does', () => {
    const ranks = [10, 9, 100, 'b', 'B', true, null, new Date(0)]
    expect(sorted(ranks)).toEqual(ranks.toSorted())
    expect(sorted([10, 9, 100])).toEqual([10, 100, 9])
  })
  it('should compare numbers, bigints and Dates by value when numeric', () => {
    expect(sorted([10, 9, 100], { numeric: true })).toEqual([9, 10, 100])
    expect(sorted([2n ** 64n + 1n, 2n ** 64n], { numeric: true })).toEqual([2n ** 64n, 2n ** 64n + 1n])
    expect(sorted([new Date(30), new Date(10), new Date(20)], { numeric: true })).toEqual([
      new Date(10),
      new Date(20),
      new Date(30),
    ])
  })
  it('should order runs of digits by their value when natural', () => {
    const names = ['file10', 'file2', 'File3']
    expect(sorted(names)).toEqual(['File3', 'file10', 'file2'])
    expect(sorted(names, { natural: true })).toEqual(['File3', 'file2', 'file10'])
  })
  it('should compare as a locale does when given one', () => {
    const words = ['z', 'ä', 'a']
    expect(sorted(words)).toEqual(['a', 'z', 'ä'])
    expect(sorted(words, { locale: 'de' })).toEqual(['a', 'ä', 'z'])
    expect(sorted(words, { locale: 'sv' })).toEqual(['a', 'z', 'ä'])
    expect(sorted(['b', 'B', 'a'], { locale: 'en' })).toEqual(['a', 'b', 'B'])
  })
  it('should compare as the locale of the machine does when the locale is true', () => {
    const words = ['z', 'ä', 'a', 'B', 'b']
    expect(sorted(words, { locale: true })).toEqual(words.toSorted(new Intl.Collator().compare))
  })
  it('should order runs of digits by their value within a locale when natural too', () => {
    const names = ['ä10', 'ä2', 'z1']
    expect(sorted(names, { locale: 'de' })).toEqual(['ä10', 'ä2', 'z1'])
    expect(sorted(names, { locale: 'de', natural: true })).toEqual(['ä2', 'ä10', 'z1'])
  })
  it('should turn the order of each method around when descending', () => {
    expect(sorted([10, 9, 100], { descending: true })).toEqual([9, 100, 10])
    expect(sorted([10, 9, 100], { numeric: true, descending: true })).toEqual([100, 10, 9])
    expect(sorted(['file10', 'file2'], { natural: true, descending: true })).toEqual(['file10', 'file2'])
    expect(sorted(['a', 'ä', 'z'], { locale: 'de', descending: true })).toEqual(['z', 'ä', 'a'])
  })
  it('should put an undefined rank last by every method, also when descending', () => {
    const orders: SortOrder[] = [{}, { numeric: true }, { natural: true }, { locale: 'en' }]
    for (const order of orders) {
      expect(sorted([undefined, 2, undefined, 1], order)).toEqual([1, 2, undefined, undefined])
      expect(sorted([undefined, 2, undefined, 1], { ...order, descending: true })).toEqual([
        2,
        1,
        undefined,
        undefined,
      ])
    }
  })
  it('should put a NaN and an invalid Date last when numeric, also when descending', () => {
    const invalid = new Date(Number.NaN)
    expect(sorted([Number.NaN, 2, invalid, 1], { numeric: true })).toEqual([1, 2, Number.NaN, invalid])
    expect(sorted([Number.NaN, 2, invalid, 1], { numeric: true, descending: true })).toEqual([
      2,
      1,
      Number.NaN,
      invalid,
    ])
  })
  it('should prepare each rank once, however often it is compared', () => {
    let reads = 0
    const ranks = Array.from({ length: 50 }, (_, index) => {
      return {
        toString: () => {
          reads++
          return `file${(index * 7) % 50}`
        },
      }
    })
    for (const order of [{}, { natural: true }, { locale: 'en' }] satisfies SortOrder[]) {
      reads = 0
      sorted(ranks, order)
      expect(reads).toBe(ranks.length)
    }
  })
  it('should keep a hole a rank that comes last', () => {
    const ranks: number[] = []
    ranks[1] = 5
    ranks.length = 3
    const column = rankColumnOf(ranks, { numeric: true })
    expect(column(1, 0)).toBeLessThan(0)
    expect(column(0, 2)).toBe(0)
  })
})
