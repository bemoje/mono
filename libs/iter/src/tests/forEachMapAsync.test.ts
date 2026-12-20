import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachMapAsync } from '../forEachMapAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachMapAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the callback (value, key, map, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachMapAsync(map, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachMapAsync(map, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachMapAsync(map, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachMapAsync(map, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachMapAsync(readonlyMap, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachMapAsync(ages, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachMapAsync(map, (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachMapAsync(map, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachMapAsync(map, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        forEachMapAsync([['a', 1]], visit)
        // @ts-expect-error the callback takes the values
        forEachMapAsync(map, visitText)
        // @ts-expect-error concurrency is a number
        forEachMapAsync(map, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachMapAsync(map, visit, { limit: 2 })
      })
    })
  })
})
