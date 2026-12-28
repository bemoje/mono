import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortAsyncIterableBy } from './sortAsyncIterableBy'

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
          await sortAsyncIterableBy(
            words(),
            async (word) => {
              return word.length
            },
            { numeric: true }
          ),
          ['a', 'bb', 'ccc'],
          'by an awaited rank'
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
      await sortAsyncIterableBy(
        numbers(),
        async (value) => {
          return -value
        },
        { numeric: true }
      )
    ).toEqual([3, 2, 1])
    expect(
      await sortAsyncIterableBy(numbers(), (value) => {
        return String(value)
      })
    ).toEqual([1, 2, 3])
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
          sortAsyncIterableBy(
            generator,
            async (value) => {
              return BigInt(value)
            },
            { numeric: true }
          )
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterableBy(
            generator,
            async (value) => {
              return value > 1 ? new Date(value) : undefined
            },
            { numeric: true }
          )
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
