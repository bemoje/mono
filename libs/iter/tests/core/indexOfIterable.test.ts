import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { indexOfIterable } from '../../src/core/indexOfIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>

describe(indexOfIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(indexOfIterable(new Set(['a', 'b', 'c']), 'c'), 2, 'the index')
      assert.deepStrictEqual(indexOfIterable(['a'], 'z'), -1, 'none')
    }).not.toThrow()
  })
  it('should give the index of the first value that is === the value', () => {
    expect(indexOfIterable([5, 7, 7], 7)).toBe(1)
    expect(indexOfIterable(new Set(['a', 'b']), 'b')).toBe(1)
    expect(indexOfIterable([0], -0)).toBe(0)
  })
  it('should stop reading at the first value that is it', () => {
    const read: number[] = []
    function* numbers() {
      for (let value = 0; value < 3; value++) {
        read.push(value)
        yield value
      }
    }
    expect(indexOfIterable(numbers(), 1)).toBe(1)
    expect(read).toEqual([0, 1])
  })
  it('should give -1 when no value is the value', () => {
    expect(indexOfIterable([1, 2], 3)).toBe(-1)
    expect(indexOfIterable([], 1)).toBe(-1)
    expect(indexOfIterable([Number.NaN], Number.NaN)).toBe(-1)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(indexOfIterable(numbers, 1)).toEqualTypeOf<number>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(indexOfIterable([1, 2] as const, 2)).toEqualTypeOf<number>()
        expectTypeOf(indexOfIterable(set, 1)).toEqualTypeOf<number>()
        expectTypeOf(indexOfIterable(generator, 1)).toEqualTypeOf<number>()
        expectTypeOf(indexOfIterable('ab', 'b')).toEqualTypeOf<number>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        indexOfIterable(1, 1)
        // @ts-expect-error the value is of the type of the values
        indexOfIterable(numbers, 'a')
      })
    })
  })
})
