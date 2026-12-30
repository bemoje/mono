import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndicesInAsyncIterable } from '../../src/core/findIndicesInAsyncIterable'
import { it } from 'vitest'

async function* asyncOf<T>(values: T[]) {
  yield* values
}

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>
declare const giveText: () => string

describe(findIndicesInAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await Array.fromAsync(
            findIndicesInAsyncIterable(asyncOf([1, 5, 2, 8]), (value) => {
              return value > 1
            })
          ),
          [1, 2, 3],
          'every index'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give every index the predicate holds for, ascending, awaiting a predicate that gives a promise', async () => {
    expect(
      await Array.fromAsync(
        findIndicesInAsyncIterable(asyncOf([4, 1, 5, 0]), async (value) => {
          return value > 3
        })
      )
    ).toEqual([0, 2])
  })

  it('should give nothing when it holds for none, and on an empty input', async () => {
    expect(
      await Array.fromAsync(
        findIndicesInAsyncIterable(asyncOf([1, 2]), () => {
          return false
        })
      )
    ).toEqual([])
    expect(
      await Array.fromAsync(
        findIndicesInAsyncIterable(asyncOf([]), () => {
          return true
        })
      )
    ).toEqual([])
  })

  it('should hand the callback (value, index)', async () => {
    const calls: unknown[][] = []
    await Array.fromAsync(
      findIndicesInAsyncIterable(asyncOf(['a', 'b']), (...args) => {
        calls.push(args)
        return false
      })
    )
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should read its input only as it is asked', async () => {
    const read: number[] = []
    async function* values() {
      for (let value = 0; value < 4; value++) {
        read.push(value)
        yield value
      }
    }
    const indices = findIndicesInAsyncIterable(values(), (value) => {
      return value % 2 === 1
    })
    expect(read).toEqual([])
    expect((await indices.next()).value).toBe(1)
    expect(read).toEqual([0, 1])
    expect((await indices.next()).value).toBe(3)
    expect(read).toEqual([0, 1, 2, 3])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesInAsyncIterable(numbers, keep)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(findIndicesInAsyncIterable(asyncIterable, keepLater)).toEqualTypeOf<
          AsyncIterableIterator<number>
        >()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndicesInAsyncIterable(asyncIterable, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        findIndicesInAsyncIterable([1], keep)
        // @ts-expect-error the predicate gives a boolean
        findIndicesInAsyncIterable(asyncIterable, giveText)
      })
    })
  })
})
