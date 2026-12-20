import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapSet } from '../flatMapSet'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const toTexts: (value: number) => string[]
declare const giveNumber: () => number
declare const giveTextsLater: () => Promise<string[]>

describe(flatMapSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...flatMapSet(new Set(['ab', 'ba']), (word) => {
            return word
          }),
        ],
        ['a', 'b'],
        'duplicates are one'
      )
    }).not.toThrow()
  })
  it('should give a Set of what the mapper gives, values that are the same as one', () => {
    const result = flatMapSet(new Set(['ab', 'bc']), (word) => {
      return word
    })
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual(['a', 'b', 'c'])
  })
  it('should hand the callback (value, value, set)', () => {
    const set = new Set(['a'])
    const calls: unknown[][] = []
    flatMapSet(set, (...args) => {
      calls.push(args)
      return []
    })
    expect(calls).toEqual([['a', 'a', set]])
    expect(calls[0][2]).toBe(set)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapSet(new Set(['ab', 'cd']), (word) => {
            return word
          })
        ).toEqualTypeOf<Set<string>>()
        expectTypeOf(
          flatMapSet(set, (value) => {
            return [value, String(value)]
          })
        ).toEqualTypeOf<Set<number | string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapSet(readonlySet, toTexts)).toEqualTypeOf<Set<string>>()
        expectTypeOf(flatMapSet(ids, toTexts)).toEqualTypeOf<Set<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapSet(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        flatMapSet([1], toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapSet(set, giveNumber)
        // @ts-expect-error a sync form takes no promise
        flatMapSet(set, giveTextsLater)
        // @ts-expect-error it takes no options
        flatMapSet(set, toTexts, { concurrency: 2 })
      })
    })
  })
})
