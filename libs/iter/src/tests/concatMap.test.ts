import { concatMap } from '../concatMap'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages

describe(concatMap.name, () => {
  it.todo('examples')
  it.todo('should give a Map of the entries of each, a later key over an earlier one in its place')
  it.todo('should give a new Map and leave the inputs unchanged')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatMap(map, map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(concatMap(map)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatMap(map, readonlyMap, ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        concatMap(map, [['a', 1]])
        // @ts-expect-error an object is no Map
        concatMap(map, { a: 1 })
      })
    })
  })
})
