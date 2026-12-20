import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapMap } from '../flatMapMap'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const pairs: [string, number][]
declare const toPairs: (value: number, key: string) => [string, boolean][]
declare const giveNumbers: () => number[]
declare const givePairsLater: () => Promise<[string, number][]>

describe(flatMapMap.name, () => {
  it.todo('examples')
  it.todo('should give a Map of the pairs the mapper gives, a later key over an earlier one')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapMap(map, (value, key) => {
            return [[key, String(value)]]
          })
        ).toEqualTypeOf<Map<string, string>>()
        expectTypeOf(
          flatMapMap(map, (value, key) => {
            return new Map([[value, key]])
          })
        ).toEqualTypeOf<Map<number, string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapMap(readonlyMap, toPairs)).toEqualTypeOf<Map<string, boolean>>()
        expectTypeOf(flatMapMap(ages, toPairs)).toEqualTypeOf<Map<string, boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapMap(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        flatMapMap(pairs, toPairs)
        // @ts-expect-error the mapper gives pairs
        flatMapMap(map, giveNumbers)
        // @ts-expect-error a sync form takes no promise
        flatMapMap(map, givePairsLater)
        // @ts-expect-error it takes no options
        flatMapMap(map, toPairs, { concurrency: 2 })
      })
    })
  })
})
