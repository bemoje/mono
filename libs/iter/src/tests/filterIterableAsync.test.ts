import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterIterableAsync } from '../filterIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const keep: () => boolean

describe(filterIterableAsync.name, () => {
  it.todo('examples')
  it.todo('should keep the values the predicate holds for, in order')
  it.todo('should hand the callback (value, index)')
  it.todo('should await a predicate that gives a promise')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterableAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
        expectTypeOf(
          filterIterableAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterableAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterableAsync([1, 2] as const, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<1 | 2>>()
        expectTypeOf(
          filterIterableAsync(set, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(
          filterIterableAsync(generator, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterIterableAsync(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        filterIterableAsync(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterIterableAsync(mixed, async () => {
          return 'yes'
        })
        // @ts-expect-error a lazy form takes no options
        filterIterableAsync(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
