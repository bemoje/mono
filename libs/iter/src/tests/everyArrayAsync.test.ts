import { describe } from 'vitest'
import { everyArrayAsync } from '../everyArrayAsync'
import { expectTypeOf } from 'vitest'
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

describe(everyArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should give whether the predicate holds for every value')
  it.todo('should hand the callback (value, index, array)')
  it.todo('should give true for an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(everyArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(everyArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        everyArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        everyArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        everyArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        everyArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
