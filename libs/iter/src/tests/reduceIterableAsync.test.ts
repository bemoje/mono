import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceIterableAsync } from '../reduceIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceIterableAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the reducer (accumulator, value, index, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceIterableAsync(numbers, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceIterableAsync(numbers, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceIterableAsync(numbers, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceIterableAsync(numbers, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceIterableAsync([1, 2] as const, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<1 | 2>>()
        expectTypeOf(
          reduceIterableAsync(set, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceIterableAsync(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceIterableAsync(numbers, (accumulator, value, index) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return accumulator
        })
        reduceIterableAsync(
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
          reduceIterableAsync(numbers, (accumulator, value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceIterableAsync(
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
        // @ts-expect-error a number is not iterable
        reduceIterableAsync(1, add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceIterableAsync(numbers, toText)
        // @ts-expect-error it takes no options
        reduceIterableAsync(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
