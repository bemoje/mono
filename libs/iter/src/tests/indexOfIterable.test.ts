import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { indexOfIterable } from '../indexOfIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>

describe(indexOfIterable.name, () => {
  it.todo('examples')
  it.todo('should give the index of the first value that is === the value')
  it.todo('should give -1 when no value is the value')
  it.todo('should read no further once it is found')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(indexOfIterable(numbers, 1)).toEqualTypeOf<number>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(indexOfIterable([1, 2] as const, 2)).toEqualTypeOf<number>()
        expectTypeOf(indexOfIterable(set, 1)).toEqualTypeOf<number>()
        expectTypeOf(indexOfIterable(generator, 1)).toEqualTypeOf<number>()
        expectTypeOf(indexOfIterable('ab', 'b')).toEqualTypeOf<number>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        indexOfIterable(1, 1)
        // @ts-expect-error the value is of the type of the values
        indexOfIterable(numbers, 'a')
      })
    })
  })
})
