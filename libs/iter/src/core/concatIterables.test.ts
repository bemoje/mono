import assert from 'node:assert'
import { expect } from 'vitest'
import { concatIterables } from './concatIterables'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const asyncGenerator: AsyncGenerator<number>

describe(concatIterables.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual([...concatIterables([1, 2], new Set([3]), [4])], [1, 2, 3, 4], 'one after another')
    }).not.toThrow()
  })
  it('should give the values of each, one after another', () => {
    function* numbers() {
      yield 3
    }
    expect([...concatIterables([1, 2], new Set([4]), numbers())]).toEqual([1, 2, 4, 3])
  })
  it('should handle no input and empty inputs', () => {
    expect([...concatIterables()]).toEqual([])
    expect([...concatIterables([], [])]).toEqual([])
    expect([...concatIterables([], [1], [])]).toEqual([1])
  })
  it('should read its input only as it is asked', () => {
    const read: string[] = []
    function* source(name: string) {
      for (const value of [1, 2]) {
        read.push(name + value)
        yield value
      }
    }
    const result = concatIterables(source('a'), source('b'))
    expect(read).toEqual([])
    result.next()
    expect(read).toEqual(['a1'])
    result.next()
    result.next()
    expect(read).toEqual(['a1', 'a2', 'b1'])
  })
  it('should be its own iterator', () => {
    const result = concatIterables([1, 2, 3])
    expect(result[Symbol.iterator]()).toBe(result)
    result.next()
    expect([...result]).toEqual([2, 3])
  })

  it('should close its input when the reader stops early', () => {
    let isClosed = false
    function* source() {
      try {
        yield* [1, 2]
      } finally {
        isClosed = true
      }
    }
    const [first] = concatIterables(source(), [3])
    expect(first).toBe(1)
    expect(isClosed).toBe(true)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatIterables(numbers, numbers)).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(concatIterables(numbers)).toEqualTypeOf<IterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatIterables(numbers, set, generator)).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(concatIterables([1] as const, [2] as const)).toEqualTypeOf<IterableIterator<1 | 2>>()
        expectTypeOf(concatIterables('ab', 'cd')).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should give the union of iterables of different types', () => {
      typeOnly(() => {
        expectTypeOf(concatIterables(numbers, 'ab', new Set([true]))).toEqualTypeOf<
          IterableIterator<number | string | boolean>
        >()
        expectTypeOf(concatIterables<number | string>(numbers, 'ab')).toEqualTypeOf<
          IterableIterator<number | string>
        >()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        concatIterables(numbers, 1)
        // @ts-expect-error an AsyncIterable is for concatAsyncIterables
        concatIterables(numbers, asyncGenerator)
      })
    })
  })
})
