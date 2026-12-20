import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { indexOfAsyncIterable } from '../indexOfAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>

describe(indexOfAsyncIterable.name, () => {
  it.todo('examples')
  it.todo('should give the index of the first value that is === the value')
  it.todo('should give -1 when no value is the value')
  it.todo('should read no further once it is found')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(indexOfAsyncIterable(numbers, 1)).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(indexOfAsyncIterable(asyncIterable, 1)).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        indexOfAsyncIterable([1], 1)
        // @ts-expect-error the value is of the type of the values
        indexOfAsyncIterable(numbers, 'a')
      })
    })
  })
})
