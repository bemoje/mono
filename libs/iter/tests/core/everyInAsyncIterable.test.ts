import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInAsyncIterable } from '../../src/core/everyInAsyncIterable'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

async function* generate<T>(...values: T[]): AsyncGenerator<T> {
  for (const value of values) {
    yield value
  }
}

declare const mixed: AsyncGenerator<number | string>
declare const asyncIterable: AsyncIterable<number>
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, ctx: { stop: () => void }) => never

describe(everyInAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await everyInAsyncIterable(generate(1, 2), async (value) => {
            return value > 0
          }),
          true,
          'all above 0'
        )
        assert.strictEqual(
          await everyInAsyncIterable(generate(1, 2), async (value) => {
            return value > 1
          }),
          false,
          'not all above 1'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give whether the predicate holds for every value', async () => {
    expect(
      await everyInAsyncIterable(generate(1, 2, 3), (value) => {
        return value > 0
      })
    ).toBe(true)
    expect(
      await everyInAsyncIterable(generate(1, 2, 3), (value) => {
        return value > 1
      })
    ).toBe(false)
  })

  it('should hand the callback (value, index)', async () => {
    const input = generate('a', 'b')
    const calls: unknown[][] = []
    const result = await everyInAsyncIterable(input, async (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should await a predicate that gives a promise', async () => {
    expect(
      await everyInAsyncIterable(generate(1, 2), async () => {
        return false
      })
    ).toBe(false)
    expect(
      await everyInAsyncIterable(generate(1, 2), async (value) => {
        return value > 0
      })
    ).toBe(true)
  })

  it('should give true for an empty input', async () => {
    let called = false
    const result = await everyInAsyncIterable(generate<number>(), () => {
      called = true
      return false
    })
    expect(result).toBe(true)
    expect(called).toBe(false)
  })

  it('should read no further once one gives false', async () => {
    const read: number[] = []
    async function* numbers() {
      for (const value of [1, 2, 3, 4]) {
        read.push(value)
        yield value
      }
    }
    const result = await everyInAsyncIterable(numbers(), (value) => {
      return value < 3
    })
    expect(result).toBe(false)
    expect(read).toEqual([1, 2, 3])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyInAsyncIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyInAsyncIterable(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInAsyncIterable(asyncIterable, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInAsyncIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        everyInAsyncIterable([1], keep)
        // @ts-expect-error the predicate gives a boolean
        everyInAsyncIterable(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyInAsyncIterable(mixed, withStop)
        // @ts-expect-error it takes no options
        everyInAsyncIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
