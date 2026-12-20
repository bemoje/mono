import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findInEntriesAsync } from '../findInEntriesAsync'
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

describe(findInEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findInEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value) => {
              return value > 0
            }
          ),
          1,
          'the first'
        )
        assert.strictEqual(
          await findInEntriesAsync(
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

  it('should give the value of the first pair found, also when it is undefined', async () => {
    const entries: [string, number | undefined][] = [
      ['a', 1],
      ['b', undefined],
      ['c', 3],
    ]
    const seen: string[] = []
    const result = await findInEntriesAsync(
      entries,
      (value, key) => {
        seen.push(key)
        return key === 'b'
      },
      { concurrency: 1 }
    )
    expect(result).toBeUndefined()
    expect(seen).toEqual(['a', 'b'])
    expect(
      await findInEntriesAsync([['a', 0]], () => {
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
    const result = await findInEntriesAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findInEntriesAsync(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findInEntriesAsync(pairs, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findInEntriesAsync(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findInEntriesAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findInEntriesAsync(map, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findInEntriesAsync(Object.entries(record), keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findInEntriesAsync(generator, keep)).toEqualTypeOf<Promise<number | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findInEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findInEntriesAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findInEntriesAsync(pairs, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        findInEntriesAsync([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        findInEntriesAsync(pairs, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findInEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        findInEntriesAsync(pairs, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findInEntriesAsync(pairs, keep, { limit: 2 })
      })
    })
  })
})
