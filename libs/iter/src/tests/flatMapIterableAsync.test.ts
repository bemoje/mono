import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapIterableAsync } from '../flatMapIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const toTexts: (value: unknown) => string[]
declare const giveNumberLater: () => Promise<number>

describe(flatMapIterableAsync.name, () => {
  it.todo('examples')
  it.todo('should give what the mapper gives for each value, one after another, in order')
  it.todo('should take any iterable from the mapper: an array, a Set, a generator, a string')
  it.todo('should hand the callback (value, index)')
  it.todo('should await a mapper that gives a promise')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterableAsync(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(
          flatMapIterableAsync(numbers, async (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterableAsync([1, 2] as const, (value) => {
            return [value]
          })
        ).toEqualTypeOf<AsyncIterableIterator<1 | 2>>()
        expectTypeOf(flatMapIterableAsync(set, toTexts)).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(flatMapIterableAsync(generator, toTexts)).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapIterableAsync(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        flatMapIterableAsync(1, toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapIterableAsync(numbers, giveNumberLater)
        // @ts-expect-error a lazy form takes no options
        flatMapIterableAsync(numbers, toTexts, { concurrency: 2 })
      })
    })
  })
})
