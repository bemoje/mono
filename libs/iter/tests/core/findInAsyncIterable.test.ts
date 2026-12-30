import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findInAsyncIterable } from '../../src/core/findInAsyncIterable'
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

describe(findInAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findInAsyncIterable(generate(1, 2), async (value) => {
            return value > 0
          }),
          1,
          'the first'
        )
        assert.strictEqual(
          await findInAsyncIterable(generate(1, 2), async (value) => {
            return value > 2
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the first value the predicate holds for', async () => {
    expect(
      await findInAsyncIterable(generate(1, 5, 8), (value) => {
        return value > 4
      })
    ).toBe(5)
  })

  it('should give undefined when it holds for none', async () => {
    expect(
      await findInAsyncIterable(generate(1, 5, 8), (value) => {
        return value > 8
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, index)', async () => {
    const input = generate('a', 'b')
    const calls: unknown[][] = []
    const result = await findInAsyncIterable(input, async (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should await a predicate that gives a promise', async () => {
    expect(
      await findInAsyncIterable(generate(1, 2), async () => {
        return false
      })
    ).toBeUndefined()
    expect(
      await findInAsyncIterable(generate(1, 5, 8), async (value) => {
        return value > 4
      })
    ).toBe(5)
  })

  it('should handle an empty input', async () => {
    let called = false
    const result = await findInAsyncIterable(generate<number>(), () => {
      called = true
      return true
    })
    expect(result).toBeUndefined()
    expect(called).toBe(false)
  })

  it('should read no further once it is found', async () => {
    const read: number[] = []
    async function* numbers() {
      for (const value of [1, 2, 3, 4]) {
        read.push(value)
        yield value
      }
    }
    expect(
      await findInAsyncIterable(numbers(), (value) => {
        return value === 2
      })
    ).toBe(2)
    expect(read).toEqual([1, 2])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findInAsyncIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findInAsyncIterable(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findInAsyncIterable(mixed, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(
          findInAsyncIterable(mixed, (value) => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<string | undefined>>()
      })
    })

    it('should not narrow by an async predicate', () => {
      typeOnly(() => {
        expectTypeOf(
          findInAsyncIterable(mixed, async (value) => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findInAsyncIterable(asyncIterable, keep)).toEqualTypeOf<Promise<number | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findInAsyncIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        findInAsyncIterable([1], keep)
        // @ts-expect-error the predicate gives a boolean
        findInAsyncIterable(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findInAsyncIterable(mixed, withStop)
        // @ts-expect-error it takes no options
        findInAsyncIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
