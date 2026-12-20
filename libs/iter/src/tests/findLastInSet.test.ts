import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastInSet } from '../findLastInSet'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const keep: () => boolean
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findLastInSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastInSet(new Set([1, 2]), (value) => {
          return value > 0
        }),
        2,
        'the last'
      )
      assert.strictEqual(
        findLastInSet(new Set([1, 2]), (value) => {
          return value > 2
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should hand the callback (value, value, set)', () => {
    const input = new Set([1, 2])
    const calls: unknown[][] = []
    const result = findLastInSet(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [2, 2, input],
      [1, 1, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInSet(set, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInSet(set, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastInSet(readonlySet, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastInSet(ids, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastInSet(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        findLastInSet([1], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastInSet(set, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastInSet(set, givePromise)
        // @ts-expect-error it takes no options
        findLastInSet(set, keep, { concurrency: 2 })
      })
    })
  })
})
