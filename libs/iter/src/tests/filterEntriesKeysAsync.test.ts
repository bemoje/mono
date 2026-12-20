import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterEntriesKeysAsync } from '../filterEntriesKeysAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: ['a' | 'b', number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const keep: () => boolean

describe(filterEntriesKeysAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterEntriesKeysAsync(
            [
              ['a', 1],
              ['b', 2],
              ['c', 3],
            ],
            async (key) => {
              return key !== 'a'
            }
          ),
          [
            ['b', 2],
            ['c', 3],
          ]
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give an array of new pairs of the kept keys', async () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const result = await filterEntriesKeysAsync(input, async (key) => {
      return key !== 'a'
    })
    expect(result).toEqual([
      ['b', 2],
      ['c', 3],
    ])
    expect(result[0]).not.toBe(input[1])
  })
  it('should hand the callback (key, value, entries, ctx)', async () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    await filterEntriesKeysAsync(container, async (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
    expect(seen[0][3]).toEqual({ stop: expect.any(Function) })
  })

  it('should hand the options on', async () => {
    await expect(filterEntriesKeysAsync([['a', 1]], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeysAsync(pairs, (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
        expectTypeOf(
          filterEntriesKeysAsync(pairs, async (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeysAsync(pairs, (key): key is 'a' => {
            return key === 'a'
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesKeysAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(filterEntriesKeysAsync(map, keep)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(filterEntriesKeysAsync(Object.entries(record), keep)).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(filterEntriesKeysAsync(generator, keep)).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterEntriesKeysAsync(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly ['a' | 'b', number]>>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeysAsync(pairs, async (key, value, entries, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesKeysAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<['a' | 'b', number][]>
        >()
        expectTypeOf(filterEntriesKeysAsync(pairs, keep, {})).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        filterEntriesKeysAsync([1, 2], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterEntriesKeysAsync(pairs, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterEntriesKeysAsync(pairs, keep, { concurrency: '2' })
      })
    })
  })
})
