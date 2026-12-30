import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceIterableAsync } from '../../src/core/reduceIterableAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceIterableAsync([1, 2, 3], async (sum, value) => {
            return sum + value
          }),
          6,
          'with no first value'
        )
        assert.strictEqual(
          await reduceIterableAsync(
            [1, 2, 3],
            async (text, value) => {
              return `${text}${value}`
            },
            ''
          ),
          '123',
          'with a first value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the reducer (accumulator, value, index, ctx)', async () => {
    const input = new Set([1, 2, 3])
    const calls: unknown[][] = []
    const result = await reduceIterableAsync(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 0, { stop: expect.any(Function) }],
      [1, 2, 1, { stop: expect.any(Function) }],
      [3, 3, 2, { stop: expect.any(Function) }],
    ])
    expect(calls[0]?.[3]).toBe(calls[1]?.[3])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceIterableAsync(numbers, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceIterableAsync(numbers, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceIterableAsync(numbers, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceIterableAsync(numbers, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceIterableAsync([1, 2] as const, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<1 | 2>>()
        expectTypeOf(
          reduceIterableAsync(set, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceIterableAsync(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceIterableAsync(numbers, (accumulator, value, index) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return accumulator
        })
        reduceIterableAsync(
          numbers,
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
          reduceIterableAsync(numbers, (accumulator, value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceIterableAsync(
            numbers,
            (accumulator, value, index, ctx) => {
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
        // @ts-expect-error a number is not iterable
        reduceIterableAsync(1, add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceIterableAsync(numbers, toText)
        // @ts-expect-error it takes no options
        reduceIterableAsync(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
