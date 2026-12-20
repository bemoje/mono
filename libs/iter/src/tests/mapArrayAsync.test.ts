import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapArrayAsync } from '../mapArrayAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyArray: readonly number[]
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should give the mapped values in the input order')
  it.todo('should hand the callback (value, index, array)')
  it.todo('should leave the input unchanged')
  it.todo('should handle an empty input')
  it.todo('should run at most concurrency callbacks at once')
  it.todo('should reject when a callback rejects or throws, leaving no rejection unhandled')
  it.todo('should reject with a RangeError on a concurrency that is not a whole number above 0')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapArrayAsync(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          mapArrayAsync(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<string[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapArrayAsync(readonlyArray, String)).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          mapArrayAsync([1, 2] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<(1 | 2)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapArrayAsync(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapArrayAsync(numbers, String, { concurrency: 2 })).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(mapArrayAsync(numbers, String, {})).toEqualTypeOf<Promise<string[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        mapArrayAsync(new Set([1]), String)
        // @ts-expect-error a mapper gets no stop context
        mapArrayAsync(numbers, withStop)
        // @ts-expect-error concurrency is a number
        mapArrayAsync(numbers, String, { concurrency: '2' })
        // @ts-expect-error no such option
        mapArrayAsync(numbers, String, { limit: 2 })
      })
    })
  })
})
