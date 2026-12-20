import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntries } from '../mapEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>

describe(mapEntries.name, () => {
  it.todo('examples')
  it.todo('should give an array of new pairs of the mapped values and their keys')
  it.todo('should hand the callback (value, key, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntries(pairs, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<[string, string][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntries(readonlyPairs, String)).toEqualTypeOf<[string, string][]>()
        expectTypeOf(mapEntries(map, String)).toEqualTypeOf<[string, string][]>()
        expectTypeOf(mapEntries(Object.entries(record), String)).toEqualTypeOf<[string, string][]>()
        expectTypeOf(mapEntries(generator, String)).toEqualTypeOf<[string, string][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntries(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntries([1, 2], String)

        // @ts-expect-error it takes no options
        mapEntries(pairs, String, { concurrency: 2 })
      })
    })
  })
})
