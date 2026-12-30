import type { SortKeys } from '../../src/types/SortKeys'
import { adaptSortKeys } from '../../src/internal/adaptSortKeys'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { resolveSortKey } from '../../src/internal/resolveSortKey'

type Word = { text: string }
type Pair = [Word, number]

const byLength = (word: Word) => {
  return word.text.length
}
const isLong = (word: Word) => {
  return word.text.length > 2
}
const ofFirst = (by: (word: Word) => unknown) => {
  return (pair: Pair) => {
    return by(pair[0])
  }
}
const pair: Pair = [{ text: 'abc' }, 0]

describe(adaptSortKeys.name, () => {
  it('should replace a selector by the adapted one', () => {
    const [key] = adaptSortKeys<[Word], [Pair]>([isLong], ofFirst)
    expect(resolveSortKey(key).by(pair)).toBe(true)
  })
  it('should replace the selector of a key with an order, and keep the order', () => {
    const [key] = adaptSortKeys<[Word], [Pair]>([{ by: isLong, descending: true }], ofFirst)
    expect(key).toEqual({ by: expect.any(Function), descending: true })
    expect(resolveSortKey(key).by(pair)).toBe(true)
  })
  it('should read the name of a property from the value the selector was given, not from what the adapted one is', () => {
    const keys = adaptSortKeys<[Word], [Pair]>(['text', { by: 'text', natural: true }], ofFirst)
    expect(resolveSortKey(keys[0]).by(pair)).toBe('abc')
    expect(keys[1]).toEqual({ by: expect.any(Function), natural: true })
    expect(resolveSortKey(keys[1]).by(pair)).toBe('abc')
  })
  it('should adapt every key, in their order', () => {
    const keys = adaptSortKeys<[Word], [Pair]>([isLong, 'text', { by: byLength, numeric: true }], ofFirst)
    expect(keys).toHaveLength(3)
    expectTypeOf(keys).toEqualTypeOf<SortKeys<[Pair]>>()
    expect(
      keys.map((key) => {
        return resolveSortKey(key).by(pair)
      })
    ).toEqual([true, 'abc', 3])
  })
  it('should leave the keys it is given unchanged', () => {
    const key = { by: isLong, descending: true }
    adaptSortKeys<[Word], [Pair]>([key], ofFirst)
    expect(key).toEqual({ by: isLong, descending: true })
  })
})
