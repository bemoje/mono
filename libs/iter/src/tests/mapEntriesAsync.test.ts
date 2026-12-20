import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntriesAsync } from '../mapEntriesAsync'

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

describe(mapEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
              ['c', 3],
            ],
            async (value) => {
              return value * 10
            }
          ),
          [
            ['a', 10],
            ['b', 20],
            ['c', 30],
          ]
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an array of new pairs of the mapped values and their keys', async () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const result = await mapEntriesAsync(input, async (value) => {
      return value * 10
    })
    expect(result).toEqual([
      ['a', 10],
      ['b', 20],
      ['c', 30],
    ])
  })
  it('should hand the callback (value, key, entries)', async () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    await mapEntriesAsync(container, async (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })

  it('should hand the options on', async () => {
    await expect(mapEntriesAsync([['a', 1]], String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntriesAsync(pairs, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(
          mapEntriesAsync(pairs, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<[string, string][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesAsync(readonlyPairs, String)).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(mapEntriesAsync(map, String)).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(mapEntriesAsync(Object.entries(record), String)).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(mapEntriesAsync(generator, String)).toEqualTypeOf<Promise<[string, string][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesAsync(pairs, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<[string, string][]>
        >()
        expectTypeOf(mapEntriesAsync(pairs, String, {})).toEqualTypeOf<Promise<[string, string][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntriesAsync([1, 2], String)
        // @ts-expect-error a mapper gets no stop context
        mapEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        mapEntriesAsync(pairs, String, { concurrency: '2' })
      })
    })
  })
})
