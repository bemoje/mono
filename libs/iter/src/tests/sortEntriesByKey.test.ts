import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortEntriesByKey } from '../sortEntriesByKey'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const compareText: (a: string, b: string) => string
declare const compareLater: (a: string, b: string) => Promise<number>

describe(sortEntriesByKey.name, () => {
  it.todo('examples')
  it.todo('should give the pairs ordered by their keys')
  it.todo('should order the keys as toSorted does with no comparator')
  it.todo('should give new pairs and leave the input unchanged')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortEntriesByKey(pairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(
          sortEntriesByKey(pairs, (a, b) => {
            return a.localeCompare(b)
          })
        ).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortEntriesByKey(readonlyPairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesByKey(map)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesByKey(Object.entries(record))).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesByKey(generator)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortEntriesByKey(pairs, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<string>()
          expectTypeOf(b).toEqualTypeOf<string>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error values are no pairs
        sortEntriesByKey([1, 2])
        // @ts-expect-error the comparator gives a number
        sortEntriesByKey(pairs, compareText)
        // @ts-expect-error a comparator is never awaited
        sortEntriesByKey(pairs, compareLater)
        // @ts-expect-error it takes no options
        sortEntriesByKey(pairs, undefined, { concurrency: 2 })
      })
    })
  })
})
