import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndexInAsyncIterable } from '../../src/core/findIndexInAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncIterable<number>
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>

const isLong = (word: string) => {
  return word.length > 1
}
async function* asyncOf<T>(values: T[]) {
  yield* values
}

describe(findIndexInAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findIndexInAsyncIterable(asyncOf(['a', 'bb', 'cc']), isLong),
          1,
          'the first index'
        )
        assert.strictEqual(await findIndexInAsyncIterable(asyncOf(['a']), isLong), -1, 'none')
      })()
    ).resolves.toBeUndefined()
  })
  it('should give -1 for an empty input', async () => {
    expect(await findIndexInAsyncIterable(asyncOf([]), isLong)).toBe(-1)
  })
  it('should await the predicate, and hand it (value, index)', async () => {
    const calls: unknown[][] = []
    const index = await findIndexInAsyncIterable(asyncOf(['a', 'b']), async (...args) => {
      calls.push(args)
      return false
    })
    expect(index).toBe(-1)
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should read no further once it is found, and close its input', async () => {
    const log: string[] = []
    async function* words() {
      try {
        for (const word of ['aa', 'b']) {
          log.push(word)
          yield word
        }
      } finally {
        log.push('closed')
      }
    }
    expect(await findIndexInAsyncIterable(words(), isLong)).toBe(0)
    expect(log).toEqual(['aa', 'closed'])
  })

  describe('types', () => {
    it('should infer the result, and hand the callback its parameters', () => {
      typeOnly(() => {
        expectTypeOf(findIndexInAsyncIterable(numbers, keep)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findIndexInAsyncIterable(numbers, keepLater)).toEqualTypeOf<Promise<number>>()
        void findIndexInAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        void findIndexInAsyncIterable([1], keep)
      })
    })
  })
})
