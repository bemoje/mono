import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastArrayAsync } from '../findLastArrayAsync'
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

describe(findLastArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should give the last value the predicate holds for')
  it.todo('should give undefined when it holds for none')
  it.todo('should hand the callback (value, index, array), the index that of the input')
  it.todo('should start the callbacks from the last index down')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findLastArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastArrayAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<1 | 2 | 3 | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findLastArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findLastArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findLastArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findLastArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
