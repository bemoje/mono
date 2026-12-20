import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortEntriesByAsync } from '../sortEntriesByAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => number

describe(sortEntriesByAsync.name, () => {
  it.todo('examples')
  it.todo('should give new pairs ordered by what the selector gives, awaited')
  it.todo('should hand the callback (value, key, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortEntriesByAsync(pairs, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(
          sortEntriesByAsync(pairs, async (value, key) => {
            return key
          })
        ).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(
          sortEntriesByAsync(pairs, async (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(
          sortEntriesByAsync(pairs, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortEntriesByAsync(readonlyPairs, toNumber)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(sortEntriesByAsync(map, toNumber)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(sortEntriesByAsync(Object.entries(record), toNumber)).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(sortEntriesByAsync(generator, toNumber)).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortEntriesByAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortEntriesByAsync(pairs, toNumber, { concurrency: 2 })).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(sortEntriesByAsync(pairs, toNumber, {})).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error values are no pairs
        sortEntriesByAsync([1, 2], toNumber)
        // @ts-expect-error a boolean is no rank
        sortEntriesByAsync(pairs, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortEntriesByAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        sortEntriesByAsync(pairs, toNumber, { concurrency: '2' })
      })
    })
  })
})
