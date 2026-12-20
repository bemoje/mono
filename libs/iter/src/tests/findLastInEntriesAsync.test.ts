import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastInEntriesAsync } from '../findLastInEntriesAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number | string][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(findLastInEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastInEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value) => {
              return value > 0
            }
          ),
          2,
          'the last'
        )
        assert.strictEqual(
          await findLastInEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value) => {
              return value > 2
            }
          ),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the value of the last pair found, also when it is undefined', async () => {
    const entries: [string, number | undefined][] = [
      ['a', 1],
      ['b', undefined],
      ['c', 3],
    ]
    const seen: string[] = []
    const result = await findLastInEntriesAsync(
      entries,
      (value, key) => {
        seen.push(key)
        return key === 'b'
      },
      { concurrency: 1 }
    )
    expect(result).toBeUndefined()
    expect(seen).toEqual(['c', 'b'])
    expect(
      await findLastInEntriesAsync([['c', 0]], () => {
        return true
      })
    ).toBe(0)
  })

  it('should hand the callback (value, key, entries)', async () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    const calls: unknown[][] = []
    const result = await findLastInEntriesAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [2, 'b', input],
      [1, 'a', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInEntriesAsync(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findLastInEntriesAsync(pairs, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInEntriesAsync(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastInEntriesAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastInEntriesAsync(map, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastInEntriesAsync(Object.entries(record), keep)).toEqualTypeOf<
          Promise<number | undefined>
        >()
        expectTypeOf(findLastInEntriesAsync(generator, keep)).toEqualTypeOf<Promise<number | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastInEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastInEntriesAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findLastInEntriesAsync(pairs, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        findLastInEntriesAsync([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastInEntriesAsync(pairs, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastInEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        findLastInEntriesAsync(pairs, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastInEntriesAsync(pairs, keep, { limit: 2 })
      })
    })
  })
})
