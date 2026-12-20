import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceMapAsync } from '../reduceMapAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceMapAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the reducer (accumulator, value, key, map, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceMapAsync(map, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceMapAsync(map, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceMapAsync(map, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceMapAsync(map, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceMapAsync(readonlyMap, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceMapAsync(ages, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceMapAsync(map, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return accumulator
        })
        reduceMapAsync(
          map,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceMapAsync(map, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceMapAsync(
            map,
            (accumulator, value, key, container, ctx) => {
              ctx.stop()
              return accumulator
            },
            ''
          )
        ).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        reduceMapAsync([['a', 1]], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceMapAsync(map, toText)
        // @ts-expect-error it takes no options
        reduceMapAsync(map, toText, '', { concurrency: 2 })
      })
    })
  })
})
