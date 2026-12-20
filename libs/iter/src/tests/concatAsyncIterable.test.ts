import assert from 'node:assert'
import { expect } from 'vitest'
import { concatAsyncIterable } from '../concatAsyncIterable'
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

describe(concatAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* later() {
          yield 3
        }
        const values = []
        for await (const value of concatAsyncIterable([1, 2], later())) {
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
    expect(await collect(concatAsyncIterable([1, 2], numbers(), new Set([4])))).toEqual([1, 2, 3, 4])
  })
  it('should handle no input and empty inputs', async () => {
    async function* none() {}
    expect(await collect(concatAsyncIterable())).toEqual([])
    expect(await collect(concatAsyncIterable([], none()))).toEqual([])
    expect(await collect(concatAsyncIterable(none(), [1], none()))).toEqual([1])
  })
  it('should read its input only as it is asked', async () => {
    const read: string[] = []
    async function* source(name: string) {
      for (const value of [1, 2]) {
        read.push(name + value)
        yield value
      }
    }
    const result = concatAsyncIterable(source('a'), source('b'))
    expect(read).toEqual([])
    await result.next()
    expect(read).toEqual(['a1'])
    await result.next()
    await result.next()
    expect(read).toEqual(['a1', 'a2', 'b1'])
  })
  it('should be its own iterator', async () => {
    const result = concatAsyncIterable([1, 2, 3])
    expect(result[Symbol.asyncIterator]()).toBe(result)
    await result.next()
    expect(await collect(result)).toEqual([2, 3])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatAsyncIterable(generator, generator)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterable(generator)).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatAsyncIterable(generator, iterable)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterable(generator, numbers, set)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterable(numbers, numbers)).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        concatAsyncIterable(generator, 1)
      })
    })
  })
})
