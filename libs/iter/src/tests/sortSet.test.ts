import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortSet } from '../sortSet'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual([...sortSet(new Set([3, 1, 2]))], [1, 2, 3], 'ascending')
      assert.deepStrictEqual(
        [
          ...sortSet(new Set([3, 1, 2]), (a, b) => {
            return b - a
          }),
        ],
        [3, 2, 1],
        'by a comparator'
      )
    }).not.toThrow()
  })
  it('should give a Set in the order of the comparator', () => {
    const input = new Set([3, 1, 2])
    const result = sortSet(input, (a, b) => {
      return b - a
    })
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual([3, 2, 1])
    expect(result).not.toBe(input)
    expect([...input]).toEqual([3, 1, 2])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortSet(set)).toEqualTypeOf<Set<number>>()
        expectTypeOf(
          sortSet(set, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<Set<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortSet(readonlySet)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortSet(ids)).toEqualTypeOf<Set<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortSet(set, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        sortSet([1])
        // @ts-expect-error the comparator gives a number
        sortSet(set, compareText)
        // @ts-expect-error a comparator is never awaited
        sortSet(set, compareLater)
        // @ts-expect-error it takes no options
        sortSet(set, undefined, { concurrency: 2 })
      })
    })
  })
})
