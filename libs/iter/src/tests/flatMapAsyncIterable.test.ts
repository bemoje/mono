import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapAsyncIterable } from '../flatMapAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>
declare const toTexts: (value: unknown) => string[]
declare const giveNumberLater: () => Promise<number>

describe(flatMapAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should give what the mapper gives for each value, one after another, in order')
  it.todo('should take any iterable from the mapper: an array, a Set, a generator, a string')
  it.todo('should hand the callback (value, index)')
  it.todo('should await a mapper that gives a promise')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapAsyncIterable(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(
          flatMapAsyncIterable(numbers, async (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapAsyncIterable(asyncIterable, toTexts)).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        flatMapAsyncIterable([1], toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapAsyncIterable(numbers, giveNumberLater)
        // @ts-expect-error it takes no options
        flatMapAsyncIterable(numbers, toTexts, { concurrency: 2 })
      })
    })
  })
})
