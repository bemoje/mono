import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterMapKeys } from '../filterMapKeys'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<'ann' | 'bo', number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const keep: () => boolean

describe(filterMapKeys.name, () => {
  it.todo('examples')
  it.todo('should give a Map of the kept entries')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapKeys(map, (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Map<'ann' | 'bo', number>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapKeys(map, (key): key is 'ann' => {
            return key === 'ann'
          })
        ).toEqualTypeOf<Map<'ann', number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterMapKeys(readonlyMap, keep)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filterMapKeys(ages, keep)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterMapKeys(map, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<'ann' | 'bo'>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<'ann' | 'bo', number>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        filterMapKeys([['a', 1]], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterMapKeys(map, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterMapKeys(map, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterMapKeys(map, keep, { concurrency: 2 })
      })
    })
  })
})
