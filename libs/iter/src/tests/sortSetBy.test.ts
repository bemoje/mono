import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortSetBy } from '../sortSetBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const toNumber: () => number
declare const toBoolean: () => boolean
declare const toLater: () => Promise<number>

describe(sortSetBy.name, () => {
  it.todo('examples')
  it.todo('should give a Set ordered by what the selector gives')
  it.todo('should hand the callback (value, value, set)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortSetBy(set, (value) => {
            return value
          })
        ).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortSetBy(set, String)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortSetBy(set, BigInt)).toEqualTypeOf<Set<number>>()
        expectTypeOf(
          sortSetBy(set, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Set<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortSetBy(readonlySet, toNumber)).toEqualTypeOf<Set<number>>()
        expectTypeOf(sortSetBy(ids, toNumber)).toEqualTypeOf<Set<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortSetBy(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        sortSetBy([1], toNumber)
        // @ts-expect-error a boolean is no rank
        sortSetBy(set, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortSetBy(set, toLater)
        // @ts-expect-error it takes no options
        sortSetBy(set, toNumber, { concurrency: 2 })
      })
    })
  })
})
