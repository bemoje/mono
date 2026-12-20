import { describe } from 'vitest'
import { someEntriesAsync } from '../someEntriesAsync'
import { expectTypeOf } from 'vitest'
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

describe(someEntriesAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the callback (value, key, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someEntriesAsync(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(
          someEntriesAsync(pairs, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someEntriesAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someEntriesAsync(map, keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someEntriesAsync(Object.entries(record), keep)).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someEntriesAsync(generator, keep)).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(someEntriesAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<Promise<boolean>>()
        expectTypeOf(someEntriesAsync(pairs, keep, {})).toEqualTypeOf<Promise<boolean>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        someEntriesAsync([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        someEntriesAsync(pairs, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        someEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        someEntriesAsync(pairs, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        someEntriesAsync(pairs, keep, { limit: 2 })
      })
    })
  })
})
