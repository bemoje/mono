import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapEntries } from '../flatMapEntries'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const toPairs: (value: number, key: string) => [string, boolean][]
declare const giveNumbers: () => number[]
declare const givePairsLater: () => Promise<[string, number][]>

describe(flatMapEntries.name, () => {
  it.todo('examples')
  it.todo('should give the pairs the mapper gives for each pair, one after another, as new pairs')
  it.todo('should hand the callback (value, key, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapEntries(pairs, (value, key) => {
            return [[key, String(value)]]
          })
        ).toEqualTypeOf<[string, string][]>()
        expectTypeOf(
          flatMapEntries(pairs, (value, key) => {
            return new Map([[value, key]])
          })
        ).toEqualTypeOf<[number, string][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapEntries(readonlyPairs, toPairs)).toEqualTypeOf<[string, boolean][]>()
        expectTypeOf(flatMapEntries(map, toPairs)).toEqualTypeOf<[string, boolean][]>()
        expectTypeOf(flatMapEntries(Object.entries(record), toPairs)).toEqualTypeOf<[string, boolean][]>()
        expectTypeOf(flatMapEntries(generator, toPairs)).toEqualTypeOf<[string, boolean][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapEntries(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        flatMapEntries([1, 2], toPairs)
        // @ts-expect-error the mapper gives pairs
        flatMapEntries(pairs, giveNumbers)
        // @ts-expect-error a sync form takes no promise
        flatMapEntries(pairs, givePairsLater)
        // @ts-expect-error it takes no options
        flatMapEntries(pairs, toPairs, { concurrency: 2 })
      })
    })
  })
})
