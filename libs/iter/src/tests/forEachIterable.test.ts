import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachIterable } from '../forEachIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachIterable.name, () => {
  it.todo('examples')
  it.todo('should run the callback for each value, in order')
  it.todo('should hand the callback (value, index)')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachIterable(numbers, visit)).toEqualTypeOf<void>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachIterable([1, 2] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2>()
        })
        forEachIterable(set, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachIterable(generator, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        forEachIterable(1, visit)
        // @ts-expect-error the callback takes the values
        forEachIterable(numbers, visitText)
        // @ts-expect-error it takes no options
        forEachIterable(numbers, visit, { concurrency: 2 })
      })
    })
  })
})
