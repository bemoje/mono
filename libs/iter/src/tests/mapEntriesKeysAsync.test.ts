import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntriesKeysAsync } from '../mapEntriesKeysAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapEntriesKeysAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapEntriesKeysAsync(
            [
              ['a', 1],
              ['b', 2],
              ['c', 3],
            ],
            async (key) => {
              return key.toUpperCase()
            }
          ),
          [
            ['A', 1],
            ['B', 2],
            ['C', 3],
          ]
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an array of new pairs of the mapped keys and their values', async () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const result = await mapEntriesKeysAsync(input, async (key) => {
      return key.toUpperCase()
    })
    expect(result).toEqual([
      ['A', 1],
      ['B', 2],
      ['C', 3],
    ])
  })
  it('should hand the callback (key, value, entries)', async () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    await mapEntriesKeysAsync(container, async (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })

  it('should hand the options on', async () => {
    await expect(mapEntriesKeysAsync([['a', 1]], String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntriesKeysAsync(pairs, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<[number, number][]>>()
        expectTypeOf(
          mapEntriesKeysAsync(pairs, async (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<[number, number][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesKeysAsync(readonlyPairs, String)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(mapEntriesKeysAsync(map, String)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(mapEntriesKeysAsync(Object.entries(record), String)).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(mapEntriesKeysAsync(generator, String)).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntriesKeysAsync(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesKeysAsync(pairs, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(mapEntriesKeysAsync(pairs, String, {})).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntriesKeysAsync([1, 2], String)
        // @ts-expect-error a mapper gets no stop context
        mapEntriesKeysAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        mapEntriesKeysAsync(pairs, String, { concurrency: '2' })
      })
    })
  })
})
