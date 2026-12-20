import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapSetAsync } from '../mapSetAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapSetAsync.name, () => {
  it.todo('examples')
  it.todo('should give a Set of the mapped values')
  it.todo('should hand the callback (value, value, set)')
  it.todo('should make values that map to the same one a single value')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapSetAsync(set, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(
          mapSetAsync(set, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Set<string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapSetAsync(readonlySet, String)).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(mapSetAsync(ids, String)).toEqualTypeOf<Promise<Set<string>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapSetAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapSetAsync(set, String, { concurrency: 2 })).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(mapSetAsync(set, String, {})).toEqualTypeOf<Promise<Set<string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        mapSetAsync([1], String)
        // @ts-expect-error a mapper gets no stop context
        mapSetAsync(set, withStop)
        // @ts-expect-error concurrency is a number
        mapSetAsync(set, String, { concurrency: '2' })
      })
    })
  })
})
