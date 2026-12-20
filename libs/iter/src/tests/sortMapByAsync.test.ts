import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortMapByAsync } from '../sortMapByAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => number

describe(sortMapByAsync.name, () => {
  it.todo('examples')
  it.todo('should give a Map ordered by what the selector gives, awaited')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortMapByAsync(map, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(
          sortMapByAsync(map, async (value, key) => {
            return key
          })
        ).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(
          sortMapByAsync(map, async (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(
          sortMapByAsync(map, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<Map<string, number>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortMapByAsync(readonlyMap, toNumber)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(sortMapByAsync(ages, toNumber)).toEqualTypeOf<Promise<Map<string, number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortMapByAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortMapByAsync(map, toNumber, { concurrency: 2 })).toEqualTypeOf<
          Promise<Map<string, number>>
        >()
        expectTypeOf(sortMapByAsync(map, toNumber, {})).toEqualTypeOf<Promise<Map<string, number>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        sortMapByAsync([['a', 1]], toNumber)
        // @ts-expect-error a boolean is no rank
        sortMapByAsync(map, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortMapByAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        sortMapByAsync(map, toNumber, { concurrency: '2' })
      })
    })
  })
})
