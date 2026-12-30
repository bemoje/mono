import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someInAsyncIterable } from '../../src/core/someInAsyncIterable'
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

describe(someInAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await someInAsyncIterable(generate(1, 2), async (value) => {
            return value > 1
          }),
          true,
          'one above 1'
        )
        assert.strictEqual(
          await someInAsyncIterable(generate(1, 2), async (value) => {
            return value > 2
          }),
          false,
          'none above 2'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give whether the predicate holds for any value', async () => {
    expect(
      await someInAsyncIterable(generate(1, 2, 3), (value) => {
        return value > 2
      })
    ).toBe(true)
    expect(
      await someInAsyncIterable(generate(1, 2, 3), (value) => {
        return value > 3
      })
    ).toBe(false)
  })

  it('should hand the callback (value, index)', async () => {
    const input = generate('a', 'b')
    const calls: unknown[][] = []
    const result = await someInAsyncIterable(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should await a predicate that gives a promise', async () => {
    expect(
      await someInAsyncIterable(generate(1, 2), async () => {
        return false
      })
    ).toBe(false)
    expect(
      await someInAsyncIterable(generate(1, 2), async (value) => {
        return value > 1
      })
    ).toBe(true)
  })

  it('should give false for an empty input', async () => {
    let called = false
    const result = await someInAsyncIterable(generate<number>(), () => {
      called = true
      return true
    })
    expect(result).toBe(false)
    expect(called).toBe(false)
  })

  it('should read no further once one gives true', async () => {
    const read: number[] = []
    async function* numbers() {
      for (const value of [1, 2, 3, 4]) {
        read.push(value)
        yield value
      }
    }
    const result = await someInAsyncIterable(numbers(), (value) => {
      return value === 2
    })
    expect(result).toBe(true)
    expect(read).toEqual([1, 2])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someInAsyncIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someInAsyncIterable(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someInAsyncIterable(asyncIterable, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someInAsyncIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        someInAsyncIterable([1], keep)
        // @ts-expect-error the predicate gives a boolean
        someInAsyncIterable(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someInAsyncIterable(mixed, withStop)
        // @ts-expect-error it takes no options
        someInAsyncIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
