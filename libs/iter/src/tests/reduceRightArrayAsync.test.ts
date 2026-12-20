import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceRightArrayAsync } from '../reduceRightArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceRightArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should reduce from the last value to the first, handing each its own index')
  it.todo('should hand the reducer (accumulator, value, index, array, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceRightArrayAsync(numbers, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceRightArrayAsync(numbers, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceRightArrayAsync(numbers, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceRightArrayAsync(numbers, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightArrayAsync(readonlyNumbers, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceRightArrayAsync([1, 2, 3] as const, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<1 | 2 | 3>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightArrayAsync(numbers, (accumulator, value, index, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<readonly number[]>()
          return accumulator
        })
        reduceRightArrayAsync(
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
          reduceRightArrayAsync(numbers, (accumulator, value, index, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceRightArrayAsync(
            numbers,
            (accumulator, value, index, container, ctx) => {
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
        // @ts-expect-error a Set is no array
        reduceRightArrayAsync(new Set([1]), add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightArrayAsync(numbers, toText)
        // @ts-expect-error it takes no options
        reduceRightArrayAsync(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
