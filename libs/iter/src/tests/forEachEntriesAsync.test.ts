import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachEntriesAsync } from '../forEachEntriesAsync'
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
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const seen: string[] = []
        await forEachEntriesAsync(
          new Map([
            ['ann', 31],
            ['bo', 7],
          ]),
          async (age, name) => {
            seen.push(`${name}:${age}`)
          }
        )
        assert.deepStrictEqual(seen, ['ann:31', 'bo:7'], 'value, then key')
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the callback (value, key, entries, ctx)', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const calls: unknown[][] = []
    await forEachEntriesAsync(input, (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      [1, 'a', input, { stop: expect.any(Function) }],
      [2, 'b', input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[2] === input
      })
    ).toBe(true)
  })

  it('should hand the options on', async () => {
    await expect(forEachEntriesAsync([['a', 1]], String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachEntriesAsync(pairs, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachEntriesAsync(pairs, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachEntriesAsync(pairs, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachEntriesAsync(pairs, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachEntriesAsync(readonlyPairs, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachEntriesAsync(map, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachEntriesAsync(Object.entries(record), (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachEntriesAsync(generator, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachEntriesAsync(pairs, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachEntriesAsync(pairs, (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachEntriesAsync(pairs, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachEntriesAsync(pairs, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        forEachEntriesAsync([1, 2], visit)
        // @ts-expect-error the callback takes the values
        forEachEntriesAsync(pairs, visitText)
        // @ts-expect-error concurrency is a number
        forEachEntriesAsync(pairs, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachEntriesAsync(pairs, visit, { limit: 2 })
      })
    })
  })
})
