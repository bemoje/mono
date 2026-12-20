import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortAsyncIterable } from '../sortAsyncIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should read all of it and give an array in the order of the comparator')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortAsyncIterable(generator)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterable(generator, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortAsyncIterable(iterable)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortAsyncIterable(generator, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        sortAsyncIterable([1])
        // @ts-expect-error the comparator gives a number
        sortAsyncIterable(generator, compareText)
        // @ts-expect-error a comparator is never awaited
        sortAsyncIterable(generator, compareLater)
        // @ts-expect-error it takes no options
        sortAsyncIterable(generator, undefined, { concurrency: 2 })
      })
    })
  })
})
