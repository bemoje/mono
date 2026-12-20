import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastEntries } from '../findLastEntries'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number | string][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const keep: () => boolean
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findLastEntries.name, () => {
  it.todo('examples')
  it.todo('should give the value of the last pair found, also when it is undefined')
  it.todo('should hand the callback (value, key, entries), from the last pair')
  it.todo('should handle an empty input')
  it.todo('should leave the input unchanged')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastEntries(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastEntries(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastEntries(readonlyPairs, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastEntries(map, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastEntries(Object.entries(record), keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastEntries(generator, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastEntries(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        findLastEntries([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastEntries(pairs, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastEntries(pairs, givePromise)
        // @ts-expect-error it takes no options
        findLastEntries(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
