import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortMap } from '../sortMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortMap.name, () => {
  it.todo('examples')
  it.todo('should give a Map ordered by its values')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortMap(map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMap(map, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortMap(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMap(ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortMap(map, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        sortMap([['a', 1]])
        // @ts-expect-error the comparator gives a number
        sortMap(map, compareText)
        // @ts-expect-error a comparator is never awaited
        sortMap(map, compareLater)
        // @ts-expect-error it takes no options
        sortMap(map, undefined, { concurrency: 2 })
      })
    })
  })
})
