import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { indexOf } from '../indexOf'
import { indexOfAsyncIterable } from '../core/indexOfAsyncIterable'
import { indexOfIterable } from '../core/indexOfIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const map: Map<string, number>
declare const set: Set<number>
declare const record: { a: number; b: string }
declare const iterable: Iterable<number>

function* generate() {
  yield 1
}

describe(indexOf.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(indexOf([1, 2, 3], 2), 1, 'an array')
      assert.strictEqual(indexOf([1, 2, 3], 9), -1, 'a missing value')
    }).not.toThrow()
  })

  it('should give the index by the rule of Array.prototype.indexOf', () => {
    const array = [1, 2, 1, Number.NaN, 0]
    expect(indexOf(array, 1)).toBe(0)
    expect(indexOf(array, 9)).toBe(-1)
    expect(indexOf(array, Number.NaN)).toBe(-1)
    expect(indexOf(array, -0)).toBe(4)
    expect(indexOf([-0], 0)).toBe(0)
    expect(array).toEqual([1, 2, 1, Number.NaN, 0])
  })

  it('should refuse a collection it has no form for', () => {
    const loose = indexOf as (collection: object, value: unknown) => unknown
    expect(() => {
      return loose(generate(), 1)
    }).toThrow(
      new TypeError(
        'indexOf takes an array: another iterable goes to a form of its own, such as indexOf.iterable.'
      )
    )
    expect(() => {
      return loose(new Set([1]), 1)
    }).toThrow(new TypeError('indexOf does not take a Set.'))
  })

  it('should carry its forms for other iterables', () => {
    expect(indexOf.iterable).toBe(indexOfIterable)
    expect(indexOf.asyncIterable).toBe(indexOfAsyncIterable)
  })

  describe('types', () => {
    it('should infer the result for an array', () => {
      typeOnly(() => {
        expectTypeOf(indexOf(numbers, 1)).toEqualTypeOf<number>()
        expectTypeOf(indexOf(readonlyNumbers, 1)).toEqualTypeOf<number>()
        expectTypeOf(indexOf([1, 2, 3] as const, 2)).toEqualTypeOf<number>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Map has no indexOf
        indexOf(map, 1)
        // @ts-expect-error a Set has no indexOf
        indexOf(set, 1)
        // @ts-expect-error a plain object has no indexOf
        indexOf(record, 1)
        // @ts-expect-error an Iterable has its own function
        indexOf(iterable, 1)
        // @ts-expect-error a generator has its own function
        indexOf(generate(), 1)
        // @ts-expect-error a string has its own function
        indexOf('ab', 'a')
        // @ts-expect-error a typed array has its own function
        indexOf(new Uint8Array(2), 1)
        // @ts-expect-error the value is of the element type
        indexOf(numbers, 'a')
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(indexOf.iterable).toEqualTypeOf<typeof indexOfIterable>()
        expectTypeOf(indexOf.asyncIterable).toEqualTypeOf<typeof indexOfAsyncIterable>()
      })
    })
  })
})
