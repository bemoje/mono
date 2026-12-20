import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapSet } from '../mapSet'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids

describe(mapSet.name, () => {
  it.todo('examples')
  it.todo('should give a Set of the mapped values')
  it.todo('should hand the callback (value, value, set)')
  it.todo('should make values that map to the same one a single value')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapSet(set, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Set<string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapSet(readonlySet, String)).toEqualTypeOf<Set<string>>()
        expectTypeOf(mapSet(ids, String)).toEqualTypeOf<Set<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapSet(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        mapSet([1], String)

        // @ts-expect-error it takes no options
        mapSet(set, String, { concurrency: 2 })
      })
    })
  })
})
