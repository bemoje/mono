import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceAsyncIterable } from '../../src/core/reduceAsyncIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* numbers(): AsyncGenerator<number> {
          yield 1
          yield 2
          yield 3
        }
        assert.strictEqual(
          await reduceAsyncIterable(numbers(), async (sum, value) => {
            return sum + value
          }),
          6,
          'with no first value'
        )
        assert.strictEqual(
          await reduceAsyncIterable(
            numbers(),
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
    const input = (async function* (): AsyncGenerator<number> {
      yield 1
      yield 2
      yield 3
    })()
    const calls: unknown[][] = []
    const result = await reduceAsyncIterable(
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
  it('should hand the second value index 1 with no first value', async () => {
    const input = (async function* (): AsyncGenerator<number> {
      yield 1
      yield 2
      yield 3
    })()
    const calls: unknown[][] = []
    const result = await reduceAsyncIterable(input, (...args) => {
      calls.push(args)
      return args[0] + args[1]
    })
    expect(result).toBe(6)
    expect(calls).toEqual([
      [1, 2, 1, { stop: expect.any(Function) }],
      [3, 3, 2, { stop: expect.any(Function) }],
    ])
  })

  it('should read the input no further after stop', async () => {
    const read: number[] = []
    async function* source() {
      for (const value of [1, 2, 3]) {
        read.push(value)
        yield value
      }
    }
    const result = await reduceAsyncIterable(
      source(),
      (sum, value, _index, ctx) => {
        ctx.stop()
        return sum + value
      },
      0
    )
    expect(result).toBe(1)
    expect(read).toEqual([1])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceAsyncIterable(numbers, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsyncIterable(numbers, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsyncIterable(numbers, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceAsyncIterable(numbers, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceAsyncIterable(asyncIterable, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceAsyncIterable(numbers, (accumulator, value, index) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return accumulator
        })
        reduceAsyncIterable(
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
          reduceAsyncIterable(numbers, (accumulator, value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceAsyncIterable(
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
        // @ts-expect-error an array is no AsyncIterable
        reduceAsyncIterable([1], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceAsyncIterable(numbers, toText)
        // @ts-expect-error it takes no options
        reduceAsyncIterable(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
