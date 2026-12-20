import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterAsyncIterable } from '../filterAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: AsyncGenerator<number | string>
declare const asyncIterable: AsyncIterable<number>
declare const keep: () => boolean

describe(filterAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should keep the values the predicate holds for, in order')
  it.todo('should hand the callback (value, index)')
  it.todo('should await a predicate that gives a promise')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterAsyncIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
        expectTypeOf(
          filterAsyncIterable(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterAsyncIterable(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterAsyncIterable(asyncIterable, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterAsyncIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        filterAsyncIterable([1], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterAsyncIterable(mixed, async () => {
          return 'yes'
        })
        // @ts-expect-error a lazy form takes no options
        filterAsyncIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
