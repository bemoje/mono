import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachAsyncIterable } from '../forEachAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should run the callback for each value, in order')
  it.todo('should hand the callback (value, index, ctx)')
  it.todo('should await each callback before the next value is read')
  it.todo('should handle an empty input')
  it.todo('should start no callback after stop, and read the input no further')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachAsyncIterable(numbers, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachAsyncIterable(numbers, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachAsyncIterable(numbers, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachAsyncIterable(numbers, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachAsyncIterable(asyncIterable, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachAsyncIterable(numbers, (value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        forEachAsyncIterable([1], visit)
        // @ts-expect-error the callback takes the values
        forEachAsyncIterable(numbers, visitText)
        // @ts-expect-error it takes no options
        forEachAsyncIterable(numbers, visit, { concurrency: 2 })
      })
    })
  })
})
