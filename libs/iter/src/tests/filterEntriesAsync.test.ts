import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterEntriesAsync } from '../filterEntriesAsync'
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

describe(filterEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterEntriesAsync(
            [
              ['a', 1],
              ['b', 2],
              ['c', 3],
            ],
            async (value) => {
              return value > 1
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
  it('should give an array of new pairs of the kept values', async () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const result = await filterEntriesAsync(input, async (value) => {
      return value > 1
    })
    expect(result).toEqual([
      ['b', 2],
      ['c', 3],
    ])
    expect(result[0]).not.toBe(input[1])
  })
  it('should hand the callback (value, key, entries, ctx)', async () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    await filterEntriesAsync(container, async (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
    expect(seen[0][3]).toEqual({ stop: expect.any(Function) })
  })

  it('should hand the options on', async () => {
    await expect(filterEntriesAsync([['a', 1]], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesAsync(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<[string, number | string][]>>()
        expectTypeOf(
          filterEntriesAsync(pairs, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<[string, number | string][]>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesAsync(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<[string, number | string][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(filterEntriesAsync(map, keep)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(filterEntriesAsync(Object.entries(record), keep)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(filterEntriesAsync(generator, keep)).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesAsync(pairs, async (value, key, entries, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<[string, number | string][]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<[string, number | string][]>
        >()
        expectTypeOf(filterEntriesAsync(pairs, keep, {})).toEqualTypeOf<Promise<[string, number | string][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        filterEntriesAsync([1, 2], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterEntriesAsync(pairs, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterEntriesAsync(pairs, keep, { concurrency: '2' })
      })
    })
  })
})
