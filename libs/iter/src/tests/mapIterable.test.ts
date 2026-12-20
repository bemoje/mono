import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapIterable } from '../mapIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>

describe(mapIterable.name, () => {
  it.todo('examples')
  it.todo('should map each value, in order')
  it.todo('should hand the callback (value, index)')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapIterable(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        const toText = (value: unknown) => {
          return String(value)
        }
        expectTypeOf(
          mapIterable([1, 2] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<IterableIterator<1 | 2>>()
        expectTypeOf(mapIterable(set, toText)).toEqualTypeOf<IterableIterator<string>>()
        expectTypeOf(mapIterable(generator, toText)).toEqualTypeOf<IterableIterator<string>>()
        expectTypeOf(mapIterable('ab', toText)).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        mapIterable(1, String)
        // @ts-expect-error it takes no options
        mapIterable(numbers, String, { concurrency: 2 })
      })
    })
  })
})
