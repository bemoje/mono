import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortMapByKey } from '../sortMapByKey'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const compareText: (a: string, b: string) => string
declare const compareLater: (a: string, b: string) => Promise<number>

describe(sortMapByKey.name, () => {
  it.todo('examples')
  it.todo('should give a Map ordered by its keys')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortMapByKey(map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMapByKey(map, (a, b) => {
            return a.localeCompare(b)
          })
        ).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortMapByKey(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMapByKey(ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortMapByKey(map, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<string>()
          expectTypeOf(b).toEqualTypeOf<string>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        sortMapByKey([['a', 1]])
        // @ts-expect-error the comparator gives a number
        sortMapByKey(map, compareText)
        // @ts-expect-error a comparator is never awaited
        sortMapByKey(map, compareLater)
        // @ts-expect-error it takes no options
        sortMapByKey(map, undefined, { concurrency: 2 })
      })
    })
  })
})
