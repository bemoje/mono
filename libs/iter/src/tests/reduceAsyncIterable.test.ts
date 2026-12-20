import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceAsyncIterable } from '../reduceAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should hand the reducer (accumulator, value, index, ctx)')
  it.todo('should hand the second value index 1 with no first value')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceAsyncIterable(numbers, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsyncIterable(numbers, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsyncIterable(numbers, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceAsyncIterable(numbers, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceAsyncIterable(asyncIterable, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceAsyncIterable(numbers, (accumulator, value, index) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return accumulator
        })
        reduceAsyncIterable(
          numbers,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceAsyncIterable(numbers, (accumulator, value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceAsyncIterable(
            numbers,
            (accumulator, value, index, ctx) => {
              ctx.stop()
              return accumulator
            },
            ''
          )
        ).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        reduceAsyncIterable([1], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceAsyncIterable(numbers, toText)
        // @ts-expect-error it takes no options
        reduceAsyncIterable(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
