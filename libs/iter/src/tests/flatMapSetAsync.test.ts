import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapSetAsync } from '../flatMapSetAsync'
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
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(flatMapSetAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          [
            ...(await flatMapSetAsync(new Set(['ab', 'ba']), async (word) => {
              return word
            })),
          ],
          ['a', 'b'],
          'duplicates are one'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give a Set of what the mapper gives, values that are the same as one', async () => {
    const result = await flatMapSetAsync(new Set(['ab', 'bc']), async (word) => {
      return word
    })
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual(['a', 'b', 'c'])
  })
  it('should hand the callback (value, value, set)', async () => {
    const set = new Set(['a'])
    const calls: unknown[][] = []
    await flatMapSetAsync(set, (...args) => {
      calls.push(args)
      return []
    })
    expect(calls).toEqual([['a', 'a', set]])
    expect(calls[0][2]).toBe(set)
  })
  it('should hand the options on', async () => {
    await expect(
      flatMapSetAsync(
        new Set([1]),
        () => {
          return []
        },
        { concurrency: 0 }
      )
    ).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapSetAsync(new Set(['ab', 'cd']), (word) => {
            return word
          })
        ).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(
          flatMapSetAsync(set, async (value) => {
            return [value, String(value)]
          })
        ).toEqualTypeOf<Promise<Set<number | string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapSetAsync(readonlySet, toTexts)).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(flatMapSetAsync(ids, toTexts)).toEqualTypeOf<Promise<Set<string>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapSetAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return []
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(flatMapSetAsync(set, toTexts, { concurrency: 2 })).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(flatMapSetAsync(set, toTexts, {})).toEqualTypeOf<Promise<Set<string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        flatMapSetAsync([1], toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapSetAsync(set, giveNumber)
        // @ts-expect-error a mapper gets no stop context
        flatMapSetAsync(set, withStop)
        // @ts-expect-error concurrency is a number
        flatMapSetAsync(set, toTexts, { concurrency: '2' })
      })
    })
  })
})
