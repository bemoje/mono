import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndicesInIterable } from '../../src/core/findIndicesInIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const keep: () => boolean
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findIndicesInIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...findIndicesInIterable(new Set([1, 5, 2, 8]), (value) => {
            return value > 1
          }),
        ],
        [1, 2, 3],
        'every index'
      )
    }).not.toThrow()
  })

  it('should give every index the predicate holds for, ascending', () => {
    expect([
      ...findIndicesInIterable('abca', (value) => {
        return value === 'a'
      }),
    ]).toEqual([0, 3])
  })

  it('should give nothing when it holds for none, and on an empty input', () => {
    expect([
      ...findIndicesInIterable([1, 2], () => {
        return false
      }),
    ]).toEqual([])
    expect([
      ...findIndicesInIterable([], () => {
        return true
      }),
    ]).toEqual([])
  })

  it('should hand the callback (value, index)', () => {
    const calls: unknown[][] = []
    const indices = findIndicesInIterable(new Set(['a', 'b']), (...args) => {
      calls.push(args)
      return false
    })
    expect([...indices]).toEqual([])
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should read its input only as it is asked', () => {
    const read: number[] = []
    function* numbers() {
      for (let value = 0; value < 4; value++) {
        read.push(value)
        yield value
      }
    }
    const indices = findIndicesInIterable(numbers(), (value) => {
      return value % 2 === 1
    })
    expect(read).toEqual([])
    expect(indices.next().value).toBe(1)
    expect(read).toEqual([0, 1])
    expect(indices.next().value).toBe(3)
    expect(read).toEqual([0, 1, 2, 3])
  })

  it('should give an iterator that takes the native helpers', () => {
    const result = findIndicesInIterable([0, 1, 2], Boolean)
    expect(result.toArray()).toEqual([1, 2])
    expectTypeOf(result).toEqualTypeOf<IteratorObject<number, undefined>>()
    expectTypeOf(result.take(1).toArray()).toEqualTypeOf<number[]>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesInIterable(mixed, keep)).toEqualTypeOf<IteratorObject<number, undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesInIterable(set, keep)).toEqualTypeOf<IteratorObject<number, undefined>>()
        expectTypeOf(findIndicesInIterable(generator, keep)).toEqualTypeOf<IteratorObject<number, undefined>>()
        expectTypeOf(findIndicesInIterable('ab', keep)).toEqualTypeOf<IteratorObject<number, undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndicesInIterable(set, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        findIndicesInIterable(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findIndicesInIterable(set, giveText)
        // @ts-expect-error a sync form takes no promise
        findIndicesInIterable(set, givePromise)
      })
    })
  })
})
