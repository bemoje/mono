import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapAsyncIterable } from '../mapAsyncIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>

describe(mapAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should map each value, in order')
  it.todo('should hand the callback (value, index)')
  it.todo('should await a mapper that gives a promise')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapAsyncIterable(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(
          mapAsyncIterable(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        const toText = (value: unknown) => {
          return String(value)
        }
        expectTypeOf(mapAsyncIterable(asyncIterable, toText)).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        mapAsyncIterable([1], String)
        // @ts-expect-error a lazy form takes no options
        mapAsyncIterable(numbers, String, { concurrency: 2 })
      })
    })
  })
})
