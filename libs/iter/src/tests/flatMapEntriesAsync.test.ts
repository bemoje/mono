import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapEntriesAsync } from '../flatMapEntriesAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const toPairs: (value: number, key: string) => [string, boolean][]
declare const giveNumbers: () => number[]
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(flatMapEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await flatMapEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
            ],
            async (value, key) => {
              return [
                [key, value],
                [key + key, value],
              ]
            }
          ),
          [
            ['a', 1],
            ['aa', 1],
            ['b', 2],
            ['bb', 2],
          ],
          'pairs'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give the pairs the mapper gives for each pair, one after another, as new pairs', async () => {
    const given: [string, number] = ['x', 0]
    const result = await flatMapEntriesAsync(
      new Map([
        ['a', 1],
        ['b', 2],
      ]),
      async (value, key) => {
        return [[key, value], given]
      }
    )
    expect(result).toEqual([
      ['a', 1],
      ['x', 0],
      ['b', 2],
      ['x', 0],
    ])
    expect(result[1]).not.toBe(given)
    expect(Array.isArray(result)).toBe(true)
  })
  it('should hand the callback (value, key, entries)', async () => {
    const entries: [string, number][] = [['a', 1]]
    const calls: unknown[][] = []
    await flatMapEntriesAsync(entries, (...args) => {
      calls.push(args)
      return []
    })
    expect(calls).toEqual([[1, 'a', entries]])
    expect(calls[0][2]).toBe(entries)
  })
  it('should hand the options on', async () => {
    await expect(
      flatMapEntriesAsync(
        [['a', 1]],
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
          flatMapEntriesAsync(pairs, (value, key) => {
            return [[key, String(value)]]
          })
        ).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(
          flatMapEntriesAsync(pairs, async (value, key) => {
            return new Map([[value, key]])
          })
        ).toEqualTypeOf<Promise<[number, string][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapEntriesAsync(readonlyPairs, toPairs)).toEqualTypeOf<Promise<[string, boolean][]>>()
        expectTypeOf(flatMapEntriesAsync(map, toPairs)).toEqualTypeOf<Promise<[string, boolean][]>>()
        expectTypeOf(flatMapEntriesAsync(Object.entries(record), toPairs)).toEqualTypeOf<
          Promise<[string, boolean][]>
        >()
        expectTypeOf(flatMapEntriesAsync(generator, toPairs)).toEqualTypeOf<Promise<[string, boolean][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return []
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(flatMapEntriesAsync(pairs, toPairs, { concurrency: 2 })).toEqualTypeOf<
          Promise<[string, boolean][]>
        >()
        expectTypeOf(flatMapEntriesAsync(pairs, toPairs, {})).toEqualTypeOf<Promise<[string, boolean][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        flatMapEntriesAsync([1, 2], toPairs)
        // @ts-expect-error the mapper gives pairs
        flatMapEntriesAsync(pairs, giveNumbers)
        // @ts-expect-error a mapper gets no stop context
        flatMapEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        flatMapEntriesAsync(pairs, toPairs, { concurrency: '2' })
      })
    })
  })
})
