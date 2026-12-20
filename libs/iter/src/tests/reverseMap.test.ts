import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseMap } from '../reverseMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages

describe(reverseMap.name, () => {
  it.todo('examples')
  it.todo('should give a Map in the opposite order')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseMap(map)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseMap(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(reverseMap(ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        reverseMap([['a', 1]])
        // @ts-expect-error it takes no callback
        reverseMap(map, String)
      })
    })
  })
})
