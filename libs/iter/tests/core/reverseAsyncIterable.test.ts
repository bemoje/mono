import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseAsyncIterable } from '../../src/core/reverseAsyncIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>

describe(reverseAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* numbers() {
          yield 1
          yield 2
          yield 3
        }
        assert.deepStrictEqual(await reverseAsyncIterable(numbers()), [3, 2, 1], 'reversed')
      })()
    ).resolves.toBeUndefined()
  })
  it('should read all of it and give the values in an array in the opposite order', async () => {
    const read: number[] = []
    async function* numbers() {
      for (const value of [1, 2, 3]) {
        read.push(value)
        yield value
      }
    }
    expect(await reverseAsyncIterable(numbers())).toEqual([3, 2, 1])
    expect(read).toEqual([1, 2, 3])
  })
  it('should handle an empty input', async () => {
    async function* none() {}
    expect(await reverseAsyncIterable(none())).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseAsyncIterable(generator)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseAsyncIterable(iterable)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        reverseAsyncIterable([1])
        // @ts-expect-error it takes no callback
        reverseAsyncIterable(generator, String)
      })
    })
  })
})
