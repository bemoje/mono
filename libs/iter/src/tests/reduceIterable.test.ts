import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceIterable } from '../reduceIterable'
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

describe(reduceIterable.name, () => {
  it.todo('examples')
  it.todo('should hand the reducer (accumulator, value, index)')
  it.todo('should hand the second value index 1 with no first value')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceIterable(numbers, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceIterable(numbers, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceIterable([1, 2] as const, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<1 | 2>()
        expectTypeOf(
          reduceIterable(set, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceIterable(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceIterable(numbers, (accumulator, value, index) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return accumulator
        })
        reduceIterable(
          numbers,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        reduceIterable(1, add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceIterable(numbers, toText)
        // @ts-expect-error a sync form takes no promise
        reduceIterable(numbers, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceIterable(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
