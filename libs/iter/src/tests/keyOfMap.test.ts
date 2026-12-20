import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keyOfMap } from '../keyOfMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const pairs: [string, number][]

describe(keyOfMap.name, () => {
  it.todo('examples')
  it.todo('should give the first key of the value in a Map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(keyOfMap(map, 7)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(keyOfMap(readonlyMap, 7)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOfMap(ages, 7)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        keyOfMap(pairs, 7)
        // @ts-expect-error the value is of the type of the values
        keyOfMap(map, 'a')
      })
    })
  })
})
