import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findMapAsync } from '../findMapAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(findMapAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findMapAsync(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findMapAsync(map, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findMapAsync(map, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findMapAsync(readonlyMap, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findMapAsync(ages, keep)).toEqualTypeOf<Promise<number | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findMapAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findMapAsync(map, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        findMapAsync([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        findMapAsync(map, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        findMapAsync(map, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findMapAsync(map, keep, { limit: 2 })
      })
    })
  })
})
