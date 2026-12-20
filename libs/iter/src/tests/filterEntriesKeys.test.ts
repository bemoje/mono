import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterEntriesKeys } from '../filterEntriesKeys'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: ['a' | 'b', number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const keep: () => boolean

describe(filterEntriesKeys.name, () => {
  it.todo('examples')
  it.todo('should give an array of new pairs of the kept keys')
  it.todo('should hand the callback (key, value, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeys(pairs, (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<['a' | 'b', number][]>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeys(pairs, (key): key is 'a' => {
            return key === 'a'
          })
        ).toEqualTypeOf<['a', number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesKeys(readonlyPairs, keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntriesKeys(map, keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntriesKeys(Object.entries(record), keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntriesKeys(generator, keep)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterEntriesKeys(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly ['a' | 'b', number]>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        filterEntriesKeys([1, 2], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterEntriesKeys(pairs, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterEntriesKeys(pairs, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterEntriesKeys(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
