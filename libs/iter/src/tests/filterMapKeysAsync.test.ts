import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterMapKeysAsync } from '../filterMapKeysAsync'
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

describe(filterMapKeysAsync.name, () => {
  it.todo('examples')
  it.todo('should give a Map of the kept entries')
  it.todo('should hand the callback the map')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapKeysAsync(map, (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Promise<Map<'ann' | 'bo', number>>>()
        expectTypeOf(
          filterMapKeysAsync(map, async (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Promise<Map<'ann' | 'bo', number>>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapKeysAsync(map, (key): key is 'ann' => {
            return key === 'ann'
          })
        ).toEqualTypeOf<Promise<Map<'ann' | 'bo', number>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterMapKeysAsync(readonlyMap, keep)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(filterMapKeysAsync(ages, keep)).toEqualTypeOf<Promise<Map<string, number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterMapKeysAsync(map, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<'ann' | 'bo'>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<'ann' | 'bo', number>>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapKeysAsync(map, async (key, value, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<Map<'ann' | 'bo', number>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterMapKeysAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<Map<'ann' | 'bo', number>>
        >()
        expectTypeOf(filterMapKeysAsync(map, keep, {})).toEqualTypeOf<Promise<Map<'ann' | 'bo', number>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        filterMapKeysAsync([['a', 1]], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterMapKeysAsync(map, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterMapKeysAsync(map, keep, { concurrency: '2' })
      })
    })
  })
})
