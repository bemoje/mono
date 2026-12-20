import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInEntriesAsync } from '../everyInEntriesAsync'
import { expectTypeOf } from 'vitest'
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

describe(everyInEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await everyInEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value) => {
              return value > 0
            }
          ),
          true,
          'all above 0'
        )
        assert.strictEqual(
          await everyInEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value) => {
              return value > 1
            }
          ),
          false,
          'not all above 1'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand the callback (value, key, entries)', async () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    const calls: unknown[][] = []
    const result = await everyInEntriesAsync(input, async (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(everyInEntriesAsync([['a', 1]], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyInEntriesAsync(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyInEntriesAsync(pairs, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInEntriesAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInEntriesAsync(map, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInEntriesAsync(Object.entries(record), keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInEntriesAsync(generator, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyInEntriesAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyInEntriesAsync(pairs, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        everyInEntriesAsync([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        everyInEntriesAsync(pairs, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyInEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        everyInEntriesAsync(pairs, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyInEntriesAsync(pairs, keep, { limit: 2 })
      })
    })
  })
})
