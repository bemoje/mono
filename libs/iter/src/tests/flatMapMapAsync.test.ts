import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapMapAsync } from '../flatMapMapAsync'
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
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(flatMapMapAsync.name, () => {
  it.todo('examples')
  it.todo('should give a Map of the pairs the mapper gives, a later key over an earlier one')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapMapAsync(map, (value, key) => {
            return [[key, String(value)]]
          })
        ).toEqualTypeOf<Promise<Map<string, string>>>()
        expectTypeOf(
          flatMapMapAsync(map, async (value, key) => {
            return new Map([[value, key]])
          })
        ).toEqualTypeOf<Promise<Map<number, string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapMapAsync(readonlyMap, toPairs)).toEqualTypeOf<Promise<Map<string, boolean>>>()
        expectTypeOf(flatMapMapAsync(ages, toPairs)).toEqualTypeOf<Promise<Map<string, boolean>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return []
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(flatMapMapAsync(map, toPairs, { concurrency: 2 })).toEqualTypeOf<
          Promise<Map<string, boolean>>
        >()
        expectTypeOf(flatMapMapAsync(map, toPairs, {})).toEqualTypeOf<Promise<Map<string, boolean>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        flatMapMapAsync(pairs, toPairs)
        // @ts-expect-error the mapper gives pairs
        flatMapMapAsync(map, giveNumbers)
        // @ts-expect-error a mapper gets no stop context
        flatMapMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        flatMapMapAsync(map, toPairs, { concurrency: '2' })
      })
    })
  })
})
