import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someInEntriesAsync } from '../someInEntriesAsync'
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

describe(someInEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await someInEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value) => {
              return value > 1
            }
          ),
          true,
          'one above 1'
        )
        assert.strictEqual(
          await someInEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value) => {
              return value > 2
            }
          ),
          false,
          'none above 2'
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
    const result = await someInEntriesAsync(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(someInEntriesAsync([['a', 1]], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someInEntriesAsync(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someInEntriesAsync(pairs, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someInEntriesAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someInEntriesAsync(map, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someInEntriesAsync(Object.entries(record), keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someInEntriesAsync(generator, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someInEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(someInEntriesAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someInEntriesAsync(pairs, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        someInEntriesAsync([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        someInEntriesAsync(pairs, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someInEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        someInEntriesAsync(pairs, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        someInEntriesAsync(pairs, keep, { limit: 2 })
      })
    })
  })
})
