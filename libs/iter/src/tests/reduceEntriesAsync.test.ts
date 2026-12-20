import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceEntriesAsync } from '../reduceEntriesAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceEntriesAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceEntriesAsync(
            [
              ['ann', 31],
              ['bo', 7],
            ],
            async (sum, age) => {
              return sum + age
            }
          ),
          38,
          'with no first value'
        )
        assert.strictEqual(
          await reduceEntriesAsync(
            [
              ['ann', 31],
              ['bo', 7],
            ],
            async (text, age, name) => {
              return `${text}${name}:${age} `
            },
            ''
          ),
          'ann:31 bo:7 ',
          'with a first value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the reducer (accumulator, value, key, entries, ctx)', async () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const calls: unknown[][] = []
    const result = await reduceEntriesAsync(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 'a', input, { stop: expect.any(Function) }],
      [1, 2, 'b', input, { stop: expect.any(Function) }],
      [3, 3, 'c', input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
    expect(calls[0]?.[4]).toBe(calls[1]?.[4])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceEntriesAsync(pairs, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceEntriesAsync(pairs, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceEntriesAsync(pairs, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceEntriesAsync(pairs, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceEntriesAsync(readonlyPairs, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(map, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(Object.entries(record), (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceEntriesAsync(pairs, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return accumulator
        })
        reduceEntriesAsync(
          pairs,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceEntriesAsync(pairs, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(
            pairs,
            (accumulator, value, key, container, ctx) => {
              ctx.stop()
              return accumulator
            },
            ''
          )
        ).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        reduceEntriesAsync([1, 2], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceEntriesAsync(pairs, toText)
        // @ts-expect-error it takes no options
        reduceEntriesAsync(pairs, toText, '', { concurrency: 2 })
      })
    })
  })
})
