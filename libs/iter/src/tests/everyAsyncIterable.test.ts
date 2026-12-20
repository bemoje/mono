import { describe } from 'vitest'
import { everyAsyncIterable } from '../everyAsyncIterable'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: AsyncGenerator<number | string>
declare const asyncIterable: AsyncIterable<number>
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, ctx: { stop: () => void }) => never

describe(everyAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should give whether the predicate holds for every value')
  it.todo('should hand the callback (value, index)')
  it.todo('should await a predicate that gives a promise')
  it.todo('should give true for an empty input')
  it.todo('should read no further once one gives false')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyAsyncIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          everyAsyncIterable(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyAsyncIterable(asyncIterable, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyAsyncIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        everyAsyncIterable([1], keep)
        // @ts-expect-error the predicate gives a boolean
        everyAsyncIterable(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        everyAsyncIterable(mixed, withStop)
        // @ts-expect-error it takes no options
        everyAsyncIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
