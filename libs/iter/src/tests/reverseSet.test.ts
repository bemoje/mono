import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseSet } from '../reverseSet'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids

describe(reverseSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual([...reverseSet(new Set([1, 2, 3]))], [3, 2, 1], 'reversed')
    }).not.toThrow()
  })
  it('should give a Set in the opposite order', () => {
    const input = new Set([1, 2, 3])
    const result = reverseSet(input)
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual([3, 2, 1])
    expect(result).not.toBe(input)
    expect([...input]).toEqual([1, 2, 3])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseSet(set)).toEqualTypeOf<Set<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseSet(readonlySet)).toEqualTypeOf<Set<number>>()
        expectTypeOf(reverseSet(ids)).toEqualTypeOf<Set<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        reverseSet([1])
        // @ts-expect-error it takes no callback
        reverseSet(set, String)
      })
    })
  })
})
