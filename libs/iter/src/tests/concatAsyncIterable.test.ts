import { concatAsyncIterable } from '../concatAsyncIterable'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>
declare const numbers: number[]
declare const set: Set<number>

describe(concatAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should give the values of each, sync or async, one after another')
  it.todo('should handle no input and empty inputs')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatAsyncIterable(generator, generator)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterable(generator)).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatAsyncIterable(generator, iterable)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterable(generator, numbers, set)).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(concatAsyncIterable(numbers, numbers)).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        concatAsyncIterable(generator, 1)
      })
    })
  })
})
