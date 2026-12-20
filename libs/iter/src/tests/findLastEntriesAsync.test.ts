import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastEntriesAsync } from '../findLastEntriesAsync'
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
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(findLastEntriesAsync.name, () => {
  it.todo('examples')
  it.todo('should give the value of the last pair found, also when it is undefined')
  it.todo('should hand the callback (value, key, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastEntriesAsync(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(
          findLastEntriesAsync(pairs, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastEntriesAsync(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastEntriesAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastEntriesAsync(map, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastEntriesAsync(Object.entries(record), keep)).toEqualTypeOf<
          Promise<number | undefined>
        >()
        expectTypeOf(findLastEntriesAsync(generator, keep)).toEqualTypeOf<Promise<number | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastEntriesAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findLastEntriesAsync(pairs, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        findLastEntriesAsync([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastEntriesAsync(pairs, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        findLastEntriesAsync(pairs, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastEntriesAsync(pairs, keep, { limit: 2 })
      })
    })
  })
})
