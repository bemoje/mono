import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInSet } from '../everyInSet'
import { expectTypeOf } from 'vitest'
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

describe(everyInSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        everyInSet(new Set([1, 2]), (value) => {
          return value > 0
        }),
        true,
        'all above 0'
      )
      assert.strictEqual(
        everyInSet(new Set([1, 2]), (value) => {
          return value > 1
        }),
        false,
        'not all above 1'
      )
    }).not.toThrow()
  })

  it('should hand the callback (value, value, set)', () => {
    const input = new Set([1, 2])
    const calls: unknown[][] = []
    const result = everyInSet(input, (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
    expect(calls).toEqual([
      [1, 1, input],
      [2, 2, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyInSet(set, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInSet(readonlySet, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyInSet(ids, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInSet(set, (value, key, container) => {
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
        everyInSet([1], keep)
        // @ts-expect-error the predicate gives a boolean
        everyInSet(set, giveText)
        // @ts-expect-error a sync form takes no promise
        everyInSet(set, givePromise)
        // @ts-expect-error it takes no options
        everyInSet(set, keep, { concurrency: 2 })
      })
    })
  })
})
