import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapArrayAsync } from '../flatMapArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyArray: readonly number[]
declare const toTexts: (value: unknown) => string[]
declare const giveNumber: () => number
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(flatMapArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should give what the mapper gives for each value, one after another, in the input order')
  it.todo('should take any iterable from the mapper: an array, a Set, a generator, a string')
  it.todo('should flatten one level only')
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
          flatMapArrayAsync(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          flatMapArrayAsync(numbers, async (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          flatMapArrayAsync(numbers, () => {
            return [[1]]
          })
        ).toEqualTypeOf<Promise<number[][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapArrayAsync(readonlyArray, toTexts)).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          flatMapArrayAsync([1, 2] as const, (value) => {
            return [value]
          })
        ).toEqualTypeOf<Promise<(1 | 2)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapArrayAsync(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
          return []
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(flatMapArrayAsync(numbers, toTexts, { concurrency: 2 })).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(flatMapArrayAsync(numbers, toTexts, {})).toEqualTypeOf<Promise<string[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        flatMapArrayAsync(new Set([1]), toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapArrayAsync(numbers, giveNumber)
        // @ts-expect-error a mapper gets no stop context
        flatMapArrayAsync(numbers, withStop)
        // @ts-expect-error concurrency is a number
        flatMapArrayAsync(numbers, toTexts, { concurrency: '2' })
        // @ts-expect-error no such option
        flatMapArrayAsync(numbers, toTexts, { limit: 2 })
      })
    })
  })
})
