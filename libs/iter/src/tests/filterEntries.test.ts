import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterEntries } from '../filterEntries'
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

describe(filterEntries.name, () => {
  it.todo('examples')
  it.todo('should give an array of new pairs of the kept values')
  it.todo('should hand the callback (value, key, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntries(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<[string, number | string][]>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntries(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterEntries(readonlyPairs, keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntries(map, keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntries(Object.entries(record), keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntries(generator, keep)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterEntries(pairs, (value, key, entries) => {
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
        filterEntries([1, 2], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterEntries(pairs, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterEntries(pairs, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterEntries(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
