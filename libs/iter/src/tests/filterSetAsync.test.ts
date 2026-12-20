import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterSetAsync } from '../filterSetAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const keep: () => boolean

describe(filterSetAsync.name, () => {
  it.todo('examples')
  it.todo('should give a Set of the kept values')
  it.todo('should hand the callback (value, value, set, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterSetAsync(set, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Set<number | string>>>()
        expectTypeOf(
          filterSetAsync(set, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<Set<number | string>>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterSetAsync(set, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<Set<number | string>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterSetAsync(readonlySet, keep)).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(filterSetAsync(ids, keep)).toEqualTypeOf<Promise<Set<number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterSetAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterSetAsync(set, async (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<Set<number | string>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterSetAsync(set, keep, { concurrency: 2 })).toEqualTypeOf<Promise<Set<number | string>>>()
        expectTypeOf(filterSetAsync(set, keep, {})).toEqualTypeOf<Promise<Set<number | string>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        filterSetAsync([1], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterSetAsync(set, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterSetAsync(set, keep, { concurrency: '2' })
      })
    })
  })
})
