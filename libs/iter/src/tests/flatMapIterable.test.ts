import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapIterable } from '../flatMapIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const toTexts: (value: unknown) => string[]
declare const giveNumber: () => number
declare const giveTextsLater: () => Promise<string[]>

describe(flatMapIterable.name, () => {
  it.todo('examples')
  it.todo('should give what the mapper gives for each value, one after another, in order')
  it.todo('should take any iterable from the mapper: an array, a Set, a generator, a string')
  it.todo('should hand the callback (value, index)')
  it.todo('should handle an empty input')
  it.todo('should read its input only as it is asked')
  it.todo('should be its own iterator')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterable(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<IterableIterator<string>>()
        expectTypeOf(
          flatMapIterable(numbers, (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<IterableIterator<number>>()
        expectTypeOf(
          flatMapIterable(['ab'], (word) => {
            return word
          })
        ).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterable([1, 2] as const, (value) => {
            return [value]
          })
        ).toEqualTypeOf<IterableIterator<1 | 2>>()
        expectTypeOf(flatMapIterable(set, toTexts)).toEqualTypeOf<IterableIterator<string>>()
        expectTypeOf(flatMapIterable(generator, toTexts)).toEqualTypeOf<IterableIterator<string>>()
        expectTypeOf(flatMapIterable('ab', toTexts)).toEqualTypeOf<IterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        flatMapIterable(1, toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapIterable(numbers, giveNumber)
        // @ts-expect-error a sync form takes no promise
        flatMapIterable(numbers, giveTextsLater)
        // @ts-expect-error it takes no options
        flatMapIterable(numbers, toTexts, { concurrency: 2 })
      })
    })
  })
})
