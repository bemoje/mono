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
  it.todo('examples')
  it.todo('should give a Set in the opposite order')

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
