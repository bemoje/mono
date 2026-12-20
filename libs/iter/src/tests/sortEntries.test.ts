import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortEntries } from '../sortEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortEntries.name, () => {
  it.todo('examples')
  it.todo('should give the pairs ordered by their values')
  it.todo('should order the values as toSorted does with no comparator')
  it.todo('should give new pairs and leave the input unchanged')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortEntries(pairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(
          sortEntries(pairs, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortEntries(readonlyPairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntries(map)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntries(Object.entries(record))).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntries(generator)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortEntries(pairs, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error values are no pairs
        sortEntries([1, 2])
        // @ts-expect-error the comparator gives a number
        sortEntries(pairs, compareText)
        // @ts-expect-error a comparator is never awaited
        sortEntries(pairs, compareLater)
        // @ts-expect-error it takes no options
        sortEntries(pairs, undefined, { concurrency: 2 })
      })
    })
  })
})
