import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortAsyncIterableBy } from '../../src/core/sortAsyncIterableBy'
import { sortBy } from '../../src/sortBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>
declare const toNumber: () => number
declare const toText: () => string
declare const toObject: () => Promise<object>
declare const withStop: (a: unknown, b: unknown, ctx: { stop: () => void }) => string

describe(sortAsyncIterableBy.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* words() {
          yield* ['ccc', 'a', 'bb']
        }
        assert.deepStrictEqual(
          await sortAsyncIterableBy(words(), { by: 'length', numeric: true }),
          ['a', 'bb', 'ccc'],
          'by the name of a property'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should read all of it and give an array ordered by what the selector gives, awaited', async () => {
    async function* numbers() {
      yield 3
      yield 1
      yield 2
    }
    expect(
      await sortAsyncIterableBy(numbers(), {
        by: async (value) => {
          return -value
        },
        numeric: true,
      })
    ).toEqual([3, 2, 1])
    expect(
      await sortAsyncIterableBy(numbers(), (value) => {
        return String(value)
      })
    ).toEqual([1, 2, 3])
  })
  it('should order by a later key what the earlier ones rank the same, as sortBy does', async () => {
    const users = [
      { name: 'bo', age: 7 },
      { name: 'ann', age: 31 },
      { name: 'ann', age: 7 },
    ]
    async function* stream() {
      yield* users
    }
    const sorted = await sortAsyncIterableBy(stream(), 'name', { by: 'age', numeric: true, descending: true })
    expect(sorted).toEqual([users[1], users[2], users[0]])
    expect(sorted).toEqual(sortBy(users, 'name', { by: 'age', numeric: true, descending: true }))
    expectTypeOf(sorted).toEqualTypeOf<{ name: string; age: number }[]>()
  })
  it('should await a property that holds a promise', async () => {
    async function* stream() {
      yield { size: Promise.resolve(10) }
      yield { size: Promise.resolve(9) }
    }
    const [first] = await sortAsyncIterableBy(stream(), { by: 'size', numeric: true })
    expect(await first?.size).toBe(9)
  })
  it('should reject when a selector does', async () => {
    async function* one() {
      yield 1
    }
    const refuse = async (): Promise<string> => {
      throw new Error('refused')
    }
    await expect(sortAsyncIterableBy(one(), refuse, String)).rejects.toThrow('refused')
  })
  it('should hand the callback (value, index)', async () => {
    async function* letters() {
      yield 'a'
      yield 'b'
    }
    const calls: unknown[][] = []
    await sortAsyncIterableBy(letters(), (...args) => {
      calls.push(args)
      return ''
    })
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortAsyncIterableBy(generator, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterableBy(generator, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterableBy(generator, {
            by: async (value) => {
              return BigInt(value)
            },
            numeric: true,
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterableBy(generator, {
            by: async (value) => {
              return value > 1 ? new Date(value) : undefined
            },
            numeric: true,
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortAsyncIterableBy(iterable, toText)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortAsyncIterableBy(generator, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return String(value)
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        sortAsyncIterableBy([1], toText)
        // @ts-expect-error a number needs numeric
        sortAsyncIterableBy(generator, toNumber)
        // @ts-expect-error no such property
        sortAsyncIterableBy(generator, 'name')
        // @ts-expect-error at least one key
        sortAsyncIterableBy(generator)
        // @ts-expect-error an object has no string to be ordered by
        sortAsyncIterableBy(generator, toObject)
        // @ts-expect-error a selector gets no stop context
        sortAsyncIterableBy(generator, withStop)
        // @ts-expect-error it takes no options
        sortAsyncIterableBy(generator, toText, { concurrency: 2 })
      })
    })
  })
})
