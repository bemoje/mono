import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseIterable } from '../reverseIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const pairs: [string, number][]

describe(reverseIterable.name, () => {
  it.todo('examples')
  it.todo('should give the values in an array in the opposite order')
  it.todo('should give a new array and leave the input unchanged')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseIterable(numbers)).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseIterable([1, 2] as const)).toEqualTypeOf<(1 | 2)[]>()
        expectTypeOf(reverseIterable(set)).toEqualTypeOf<number[]>()
        expectTypeOf(reverseIterable(generator)).toEqualTypeOf<number[]>()
        expectTypeOf(reverseIterable(pairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(reverseIterable('ab')).toEqualTypeOf<string[]>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        reverseIterable(1)
        // @ts-expect-error it takes no callback
        reverseIterable(numbers, String)
      })
    })
  })
})
