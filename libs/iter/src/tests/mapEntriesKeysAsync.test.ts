import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntriesKeysAsync } from '../mapEntriesKeysAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapEntriesKeysAsync.name, () => {
  it.todo('examples')
  it.todo('should give an array of new pairs of the mapped keys and their values')
  it.todo('should hand the callback (key, value, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntriesKeysAsync(pairs, (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<[number, number][]>>()
        expectTypeOf(
          mapEntriesKeysAsync(pairs, async (key) => {
            return key.length
          })
        ).toEqualTypeOf<Promise<[number, number][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesKeysAsync(readonlyPairs, String)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(mapEntriesKeysAsync(map, String)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(mapEntriesKeysAsync(Object.entries(record), String)).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(mapEntriesKeysAsync(generator, String)).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntriesKeysAsync(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesKeysAsync(pairs, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(mapEntriesKeysAsync(pairs, String, {})).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntriesKeysAsync([1, 2], String)
        // @ts-expect-error a mapper gets no stop context
        mapEntriesKeysAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        mapEntriesKeysAsync(pairs, String, { concurrency: '2' })
      })
    })
  })
})
