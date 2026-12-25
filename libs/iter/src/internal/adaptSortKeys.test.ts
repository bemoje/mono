import { adaptSortKeys } from './adaptSortKeys'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { resolveSortKey } from './resolveSortKey'

type Word = { text: string }
type Pair = [Word, number]

const byLength = (word: Word) => {
  return word.text.length
}
const ofFirst = (by: (word: Word) => unknown) => {
  return (pair: Pair) => {
    return by(pair[0])
  }
}
const pair: Pair = [{ text: 'abc' }, 0]

describe(adaptSortKeys.name, () => {
  it('should replace a selector by the adapted one', () => {
    const [key] = adaptSortKeys<[Word], [Pair]>([byLength], ofFirst)
    expect(resolveSortKey(key).by(pair)).toBe(3)
  })
  it('should replace the selector of a key with an order, and keep the order', () => {
    const [key] = adaptSortKeys<[Word], [Pair]>([{ by: byLength, descending: true }], ofFirst)
    expect(key).toEqual({ by: expect.any(Function), descending: true })
    expect(resolveSortKey(key).by(pair)).toBe(3)
  })
  it('should read the name of a property from the value the selector was given, not from what the adapted one is', () => {
    const keys = adaptSortKeys<[Word], [Pair]>(['text', { by: 'text', natural: true }], ofFirst)
    expect(resolveSortKey(keys[0]).by(pair)).toBe('abc')
    expect(keys[1]).toEqual({ by: expect.any(Function), natural: true })
    expect(resolveSortKey(keys[1]).by(pair)).toBe('abc')
  })
  it('should adapt every key, in their order', () => {
    const keys = adaptSortKeys<[Word], [Pair]>([byLength, 'text', { by: byLength, numeric: true }], ofFirst)
    expect(keys).toHaveLength(3)
    expect(
      keys.map((key) => {
        return resolveSortKey(key).by(pair)
      })
    ).toEqual([3, 'abc', 3])
  })
  it('should leave the keys it is given unchanged', () => {
    const key = { by: byLength, descending: true }
    adaptSortKeys<[Word], [Pair]>([key], ofFirst)
    expect(key).toEqual({ by: byLength, descending: true })
  })
})
