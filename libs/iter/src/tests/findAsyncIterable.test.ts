import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findAsyncIterable } from '../findAsyncIterable'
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

describe(findAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should give the first value the predicate holds for')
  it.todo('should give undefined when it holds for none')
  it.todo('should hand the callback (value, index)')
  it.todo('should await a predicate that gives a promise')
  it.todo('should handle an empty input')
  it.todo('should read no further once it is found')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findAsyncIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findAsyncIterable(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findAsyncIterable(mixed, (value): value is string => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(
          findAsyncIterable(mixed, (value) => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<string | undefined>>()
      })
    })

    it('should not narrow by an async predicate', () => {
      typeOnly(() => {
        expectTypeOf(
          findAsyncIterable(mixed, async (value) => {
            return typeof value === 'string'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findAsyncIterable(asyncIterable, keep)).toEqualTypeOf<Promise<number | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findAsyncIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        findAsyncIterable([1], keep)
        // @ts-expect-error the predicate gives a boolean
        findAsyncIterable(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findAsyncIterable(mixed, withStop)
        // @ts-expect-error it takes no options
        findAsyncIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
