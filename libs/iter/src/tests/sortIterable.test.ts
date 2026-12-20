import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortIterable } from '../sortIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortIterable.name, () => {
  it.todo('examples')
  it.todo('should order the values by the comparator')
  it.todo('should order as toSorted does with no comparator')
  it.todo('should keep equal elements in their order')
  it.todo('should give a new array and leave the input unchanged')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortIterable(numbers)).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortIterable(numbers, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortIterable([2, 1] as const)).toEqualTypeOf<(2 | 1)[]>()
        expectTypeOf(sortIterable(set)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterable(generator)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterable('ba')).toEqualTypeOf<string[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortIterable(numbers, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        sortIterable(1)
        // @ts-expect-error the comparator gives a number
        sortIterable(numbers, compareText)
        // @ts-expect-error a comparator is never awaited
        sortIterable(numbers, compareLater)
        // @ts-expect-error it takes no options
        sortIterable(numbers, undefined, { concurrency: 2 })
      })
    })
  })
})
