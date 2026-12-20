import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseAsyncIterable } from '../reverseAsyncIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>

describe(reverseAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should read all of it and give the values in an array in the opposite order')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseAsyncIterable(generator)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseAsyncIterable(iterable)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        reverseAsyncIterable([1])
        // @ts-expect-error it takes no callback
        reverseAsyncIterable(generator, String)
      })
    })
  })
})
