import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapMapKeys } from '../mapMapKeys'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages

describe(mapMapKeys.name, () => {
  it.todo('examples')
  it.todo('should give a Map of the mapped keys')
  it.todo('should hand the callback the map')
  it.todo('should let a later entry win over an earlier one of the same new key')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapMapKeys(map, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Map<number, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapMapKeys(readonlyMap, String)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(mapMapKeys(ages, String)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapMapKeys(map, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        mapMapKeys([['a', 1]], String)

        // @ts-expect-error it takes no options
        mapMapKeys(map, String, { concurrency: 2 })
      })
    })
  })
})
