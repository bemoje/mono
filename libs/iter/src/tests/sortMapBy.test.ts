import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortMapBy } from '../sortMapBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const toNumber: () => number
declare const toBoolean: () => boolean
declare const toLater: () => Promise<number>

describe(sortMapBy.name, () => {
  it.todo('examples')
  it.todo('should give a Map ordered by what the selector gives')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortMapBy(map, (value) => {
            return value
          })
        ).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMapBy(map, (value, key) => {
            return key
          })
        ).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMapBy(map, BigInt)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMapBy(map, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortMapBy(readonlyMap, toNumber)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMapBy(ages, toNumber)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortMapBy(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        sortMapBy([['a', 1]], toNumber)
        // @ts-expect-error a boolean is no rank
        sortMapBy(map, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortMapBy(map, toLater)
        // @ts-expect-error it takes no options
        sortMapBy(map, toNumber, { concurrency: 2 })
      })
    })
  })
})
