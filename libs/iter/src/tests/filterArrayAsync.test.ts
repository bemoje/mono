import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterArrayAsync } from '../filterArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const readonlyArray: readonly number[]
declare const keep: () => boolean

describe(filterArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should keep the values the predicate holds for, in order')
  it.todo('should hand the callback (value, index, array, ctx)')
  it.todo('should give a new array and leave the input unchanged')
  it.todo('should handle an empty input')
  it.todo('should run at most concurrency callbacks at once')
  it.todo('should start no callback after stop')
  it.todo('should start no callback after a stop before the first await, with no concurrency')
  it.todo('should reject when a callback rejects or throws, leaving no rejection unhandled')
  it.todo('should reject with a RangeError on a concurrency that is not a whole number above 0')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
        expectTypeOf(
          filterArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(readonlyArray, () => {
            return true
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          filterArrayAsync([1, 2, 3] as const, (value) => {
            return value > 1
          })
        ).toEqualTypeOf<Promise<(1 | 2 | 3)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(mixed, async (value, index, array, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(
            mixed,
            () => {
              return true
            },
            { concurrency: 2 }
          )
        ).toEqualTypeOf<Promise<(number | string)[]>>()
        expectTypeOf(
          filterArrayAsync(
            mixed,
            () => {
              return true
            },
            {}
          )
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        filterArrayAsync(new Set([1]), () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterArrayAsync(mixed, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        filterArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
