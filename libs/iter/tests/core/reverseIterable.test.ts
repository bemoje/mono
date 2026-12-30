import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseIterable } from '../../src/core/reverseIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const pairs: [string, number][]

describe(reverseIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(reverseIterable(new Set([1, 2, 3])), [3, 2, 1], 'a Set')
      assert.deepStrictEqual(reverseIterable('abc'), ['c', 'b', 'a'], 'a string')
    }).not.toThrow()
  })
  it('should give the values in an array in the opposite order', () => {
    function* numbers() {
      yield 1
      yield 2
      yield 3
    }
    expect(reverseIterable(numbers())).toEqual([3, 2, 1])
    expect(reverseIterable(new Set(['a', 'b']))).toEqual(['b', 'a'])
  })
  it('should give a new array and leave the input unchanged', () => {
    const input = [1, 2, 3]
    const result = reverseIterable(input)
    expect(result).not.toBe(input)
    expect(input).toEqual([1, 2, 3])
  })
  it('should handle an empty input', () => {
    expect(reverseIterable([])).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseIterable(numbers)).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseIterable([1, 2] as const)).toEqualTypeOf<(1 | 2)[]>()
        expectTypeOf(reverseIterable(set)).toEqualTypeOf<number[]>()
        expectTypeOf(reverseIterable(generator)).toEqualTypeOf<number[]>()
        expectTypeOf(reverseIterable(pairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(reverseIterable('ab')).toEqualTypeOf<string[]>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        reverseIterable(1)
        // @ts-expect-error it takes no callback
        reverseIterable(numbers, String)
      })
    })
  })
})
