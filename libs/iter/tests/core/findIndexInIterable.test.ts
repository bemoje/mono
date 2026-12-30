import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndexInIterable } from '../../src/core/findIndexInIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>

const isLong = (word: string) => {
  return word.length > 1
}

describe(findIndexInIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(findIndexInIterable(new Set(['a', 'bb', 'cc']), isLong), 1, 'the first index')
      assert.strictEqual(findIndexInIterable(['a'], isLong), -1, 'none')
    }).not.toThrow()
  })
  it('should give -1 for an empty input', () => {
    expect(findIndexInIterable([], isLong)).toBe(-1)
  })
  it('should hand the predicate (value, index)', () => {
    const calls: unknown[][] = []
    findIndexInIterable('ab', (...args) => {
      calls.push(args)
      return false
    })
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should read no further once it is found, and close its input', () => {
    const log: string[] = []
    function* words() {
      try {
        for (const word of ['aa', 'b']) {
          log.push(word)
          yield word
        }
      } finally {
        log.push('closed')
      }
    }
    expect(findIndexInIterable(words(), isLong)).toBe(0)
    expect(log).toEqual(['aa', 'closed'])
  })

  describe('types', () => {
    it('should infer the result, and hand the callback its parameters', () => {
      typeOnly(() => {
        expectTypeOf(findIndexInIterable(numbers, keep)).toEqualTypeOf<number>()
        findIndexInIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        findIndexInIterable(1, keep)
        // @ts-expect-error the predicate gives no promise
        findIndexInIterable(numbers, keepLater)
      })
    })
  })
})
