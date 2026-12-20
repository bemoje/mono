import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastSet } from '../findLastSet'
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

describe(findLastSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastSet(new Set([1, 2]), (value) => {
          return value > 0
        }),
        2,
        'the last'
      )
      assert.strictEqual(
        findLastSet(new Set([1, 2]), (value) => {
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
    const result = findLastSet(input, (...args) => {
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
          findLastSet(set, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastSet(set, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastSet(readonlySet, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastSet(ids, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastSet(set, (value, key, container) => {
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
        findLastSet([1], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastSet(set, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastSet(set, givePromise)
        // @ts-expect-error it takes no options
        findLastSet(set, keep, { concurrency: 2 })
      })
    })
  })
})
