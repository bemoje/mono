import { describe } from 'vitest'
import { someSetAsync } from '../someSetAsync'
import { expectTypeOf } from 'vitest'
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
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(someSetAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the callback (value, value, set)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someSetAsync(set, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someSetAsync(set, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someSetAsync(readonlySet, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someSetAsync(ids, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someSetAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(someSetAsync(set, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someSetAsync(set, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        someSetAsync([1], keep)
        // @ts-expect-error the predicate gives a boolean
        someSetAsync(set, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someSetAsync(set, withStop)
        // @ts-expect-error concurrency is a number
        someSetAsync(set, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        someSetAsync(set, keep, { limit: 2 })
      })
    })
  })
})
