import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntriesKeys } from '../mapEntriesKeys'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>

describe(mapEntriesKeys.name, () => {
  it.todo('examples')
  it.todo('should give an array of new pairs of the mapped keys and their values')
  it.todo('should hand the callback (key, value, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntriesKeys(pairs, (key) => {
            return key.length
          })
        ).toEqualTypeOf<[number, number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesKeys(readonlyPairs, String)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(mapEntriesKeys(map, String)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(mapEntriesKeys(Object.entries(record), String)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(mapEntriesKeys(generator, String)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntriesKeys(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntriesKeys([1, 2], String)

        // @ts-expect-error it takes no options
        mapEntriesKeys(pairs, String, { concurrency: 2 })
      })
    })
  })
})
