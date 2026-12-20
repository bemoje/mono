import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapMapAsync } from '../mapMapAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapMapAsync.name, () => {
  it.todo('examples')
  it.todo('should give a Map of the mapped values')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapMapAsync(map, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(
          mapMapAsync(map, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Map<string, string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapMapAsync(readonlyMap, String)).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapMapAsync(ages, String)).toEqualTypeOf<Promise<Map<string, string>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapMapAsync(map, String, { concurrency: 2 })).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(mapMapAsync(map, String, {})).toEqualTypeOf<Promise<Map<string, string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        mapMapAsync([['a', 1]], String)
        // @ts-expect-error a mapper gets no stop context
        mapMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        mapMapAsync(map, String, { concurrency: '2' })
      })
    })
  })
})
