import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterIterable } from '../filterIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const keep: () => boolean

describe(filterIterable.name, () => {
  it.todo('examples')
  it.todo('should keep the values the predicate holds for, in order')
  it.todo('should hand the callback (value, index)')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<IterableIterator<number | string>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterable(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<IterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterable([1, 2] as const, () => {
            return true
          })
        ).toEqualTypeOf<IterableIterator<1 | 2>>()
        expectTypeOf(
          filterIterable(set, () => {
            return true
          })
        ).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(
          filterIterable(generator, () => {
            return true
          })
        ).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(
          filterIterable('ab', () => {
            return true
          })
        ).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        filterIterable(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterIterable(mixed, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterIterable(mixed, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
