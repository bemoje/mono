import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { indexOfAsyncIterable } from '../../src/core/indexOfAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>

describe(indexOfAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        async function* letters() {
          yield 'a'
          yield 'b'
        }
        assert.deepStrictEqual(await indexOfAsyncIterable(letters(), 'b'), 1, 'the index')
        assert.deepStrictEqual(await indexOfAsyncIterable(letters(), 'z'), -1, 'none')
      })()
    ).resolves.toBeUndefined()
  })
  it('should give the index of the first value that is === the value', async () => {
    async function* numbers() {
      yield 5
      yield 7
      yield 7
    }
    expect(await indexOfAsyncIterable(numbers(), 7)).toBe(1)
  })
  it('should give 0 for the first value and not take a value that is only == it', async () => {
    async function* mixed() {
      yield '7'
      yield 7
    }
    expect(await indexOfAsyncIterable(mixed(), 7)).toBe(1)
    expect(await indexOfAsyncIterable(mixed(), '7')).toBe(0)
  })
  it('should stop reading at the first value that is it', async () => {
    const read: number[] = []
    async function* numbers() {
      for (let value = 0; value < 3; value++) {
        read.push(value)
        yield value
      }
    }
    expect(await indexOfAsyncIterable(numbers(), 1)).toBe(1)
    expect(read).toEqual([0, 1])
  })
  it('should give -1 when no value is the value', async () => {
    async function* numbers() {
      yield 1
    }
    async function* none() {}
    expect(await indexOfAsyncIterable(numbers(), 3)).toBe(-1)
    expect(await indexOfAsyncIterable(none(), 1)).toBe(-1)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(indexOfAsyncIterable(numbers, 1)).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(indexOfAsyncIterable(asyncIterable, 1)).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        indexOfAsyncIterable([1], 1)
        // @ts-expect-error the value is of the type of the values
        indexOfAsyncIterable(numbers, 'a')
      })
    })
  })
})
