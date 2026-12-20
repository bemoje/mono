import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndexArrayAsync } from '../findIndexArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const readonlyArray: readonly number[]
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(findIndexArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should give the least index the predicate holds for')
  it.todo('should give -1 when it holds for none, and on an empty input')
  it.todo('should hand the callback (value, index, array)')
  it.todo('should await a predicate that gives a promise')
  it.todo('should start the callbacks in index order')
  it.todo('should start all callbacks at once with no concurrency')
  it.todo('should run at most concurrency callbacks at once')
  it.todo('should start no callback once the answer is known')
  it.todo('should reject when a callback rejects or throws')
  it.todo('should reject with a RangeError on a concurrency that is not a whole number above 0')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findIndexArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          findIndexArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findIndexArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findIndexArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndexArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        findIndexArrayAsync([1, 2, 3] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2 | 3>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findIndexArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findIndexArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findIndexArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findIndexArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findIndexArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findIndexArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findIndexArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
