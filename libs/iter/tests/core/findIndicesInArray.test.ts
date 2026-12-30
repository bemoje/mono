import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndicesInArray } from '../../src/core/findIndicesInArray'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const readonlyArray: readonly number[]
declare const keep: () => boolean
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findIndicesInArray.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        findIndicesInArray([1, 5, 2, 8], (value) => {
          return value > 1
        }),
        [1, 2, 3],
        'every index'
      )
      assert.deepStrictEqual(
        findIndicesInArray([1, 5], (value) => {
          return value > 5
        }),
        [],
        'none'
      )
    }).not.toThrow()
  })

  it('should give every index the predicate holds for, ascending', () => {
    expect(
      findIndicesInArray([4, 1, 5, 0, 7], (value) => {
        return value > 3
      })
    ).toEqual([0, 2, 4])
  })

  it('should give [] when it holds for none, and on an empty array', () => {
    expect(
      findIndicesInArray([1, 2], () => {
        return false
      })
    ).toEqual([])
    expect(
      findIndicesInArray([], () => {
        return true
      })
    ).toEqual([])
  })

  it('should hand the callback (value, index, array)', () => {
    const input = [10, 20]
    const calls: unknown[][] = []
    findIndicesInArray(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(calls).toEqual([
      [10, 0, input],
      [20, 1, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should visit a hole as undefined, as the native findIndex does', () => {
    const sparse: (number | undefined)[] = []
    sparse[1] = 1
    sparse[3] = undefined
    const isUndefined = (value: number | undefined) => {
      return value === undefined
    }
    expect(sparse.findIndex(isUndefined)).toBe(0)
    expect(findIndicesInArray(sparse, isUndefined)).toEqual([0, 2, 3])
  })

  it('should give a plain array for a subclass of Array', () => {
    class Rows extends Array<number> {}
    const indices = findIndicesInArray(Rows.from([1, 2]), () => {
      return true
    })
    expect(indices).toEqual([0, 1])
    expect(indices).not.toBeInstanceOf(Rows)
  })

  it('should visit no value that the predicate adds', () => {
    const growing = [1]
    const indices = findIndicesInArray(growing, () => {
      growing.push(1)
      return true
    })
    expect(indices).toEqual([0])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesInArray(mixed, keep)).toEqualTypeOf<number[]>()
        expectTypeOf(findIndicesInArray(readonlyArray, keep)).toEqualTypeOf<number[]>()
        expectTypeOf(findIndicesInArray([1, 2, 3] as const, keep)).toEqualTypeOf<number[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndicesInArray(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findIndicesInArray(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findIndicesInArray(mixed, giveText)
        // @ts-expect-error a sync form takes no promise
        findIndicesInArray(mixed, givePromise)
        // @ts-expect-error it takes no options
        findIndicesInArray(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
