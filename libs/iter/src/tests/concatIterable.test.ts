import { concatIterable } from '../concatIterable'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const asyncGenerator: AsyncGenerator<number>

describe(concatIterable.name, () => {
  it.todo('examples')
  it.todo('should give the values of each, one after another')
  it.todo('should handle no input and empty inputs')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatIterable(numbers, numbers)).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(concatIterable(numbers)).toEqualTypeOf<IterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatIterable(numbers, set, generator)).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(concatIterable([1] as const, [2] as const)).toEqualTypeOf<IterableIterator<1 | 2>>()
        expectTypeOf(concatIterable('ab', 'cd')).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        concatIterable(numbers, 1)
        // @ts-expect-error an AsyncIterable is for concatAsyncIterable
        concatIterable(numbers, asyncGenerator)
      })
    })
  })
})
