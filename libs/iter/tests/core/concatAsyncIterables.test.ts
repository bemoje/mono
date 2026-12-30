import assert from 'node:assert'
import { expect } from 'vitest'
import { concatAsyncIterables } from '../../src/core/concatAsyncIterables'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>
declare const numbers: number[]
declare const set: Set<number>

describe(concatAsyncIterables.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* later() {
          yield 3
        }
        const values = []
        for await (const value of concatAsyncIterables([1, 2], later())) {
          values.push(value)
        }
        assert.deepStrictEqual(values, [1, 2, 3], 'sync and async, one after another')
      })()
    ).resolves.toBeUndefined()
  })
  async function collect<T>(iterable: AsyncIterable<T>) {
    const values: T[] = []
    for await (const value of iterable) {
      values.push(value)
    }
    return values
  }
  it('should give the values of each, sync or async, one after another', async () => {
    async function* numbers() {
      yield 3
    }
    expect(await collect(concatAsyncIterables([1, 2], numbers(), new Set([4])))).toEqual([1, 2, 3, 4])
  })
  it('should handle no input and empty inputs', async () => {
    async function* none() {}
    expect(await collect(concatAsyncIterables())).toEqual([])
    expect(await collect(concatAsyncIterables([], none()))).toEqual([])
    expect(await collect(concatAsyncIterables(none(), [1], none()))).toEqual([1])
  })
  it('should read its input only as it is asked', async () => {
    const read: string[] = []
    async function* source(name: string) {
      for (const value of [1, 2]) {
        read.push(name + value)
        yield value
      }
    }
    const result = concatAsyncIterables(source('a'), source('b'))
    expect(read).toEqual([])
    await result.next()
    expect(read).toEqual(['a1'])
    await result.next()
    await result.next()
    expect(read).toEqual(['a1', 'a2', 'b1'])
  })
  it('should be its own iterator', async () => {
    const result = concatAsyncIterables([1, 2, 3])
    expect(result[Symbol.asyncIterator]()).toBe(result)
    await result.next()
    expect(await collect(result)).toEqual([2, 3])
  })

  it('should close its input when the reader stops early', async () => {
    let isClosed = false
    async function* source() {
      try {
        yield* [1, 2]
      } finally {
        isClosed = true
      }
    }
    const result = concatAsyncIterables(source(), [3])
    await result.next()
    await result.return?.(undefined)
    expect(isClosed).toBe(true)
  })

  it('should give what a promise in a sync iterable resolves to', async () => {
    const later: (number | Promise<string>)[] = [1, Promise.resolve('b')]
    const values = await collect(concatAsyncIterables([Promise.resolve(true)], later))
    expect(values).toEqual([true, 1, 'b'])
    expectTypeOf(values).toEqualTypeOf<(boolean | number | string)[]>()
  })

  it('should give a promise that an async iterable gives as it is', async () => {
    const promise = Promise.resolve(1)
    const source: AsyncIterable<Promise<number>> = {
      [Symbol.asyncIterator]: () => {
        return {
          next: () => {
            return Promise.resolve({ done: false, value: promise })
          },
        }
      },
    }
    const result = await concatAsyncIterables(source).next()
    expect(result.value).toBe(promise)
    expectTypeOf(concatAsyncIterables(source)).toEqualTypeOf<AsyncIterableIterator<Promise<number>>>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatAsyncIterables(generator, generator)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterables(generator)).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatAsyncIterables(generator, iterable)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterables(generator, numbers, set)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterables(numbers, numbers)).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should give the union of iterables of different types', () => {
      typeOnly(() => {
        expectTypeOf(concatAsyncIterables(generator, 'ab', new Set([true]))).toEqualTypeOf<
          AsyncIterableIterator<number | string | boolean>
        >()
        expectTypeOf(concatAsyncIterables<number | string>(numbers, 'ab')).toEqualTypeOf<
          AsyncIterableIterator<number | string>
        >()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        concatAsyncIterables(generator, 1)
      })
    })
  })
})
