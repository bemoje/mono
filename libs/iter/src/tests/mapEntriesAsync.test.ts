import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntriesAsync } from '../mapEntriesAsync'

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

describe(mapEntriesAsync.name, () => {
  it.todo('examples')
  it.todo('should give an array of new pairs of the mapped values and their keys')
  it.todo('should hand the callback (value, key, entries)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntriesAsync(pairs, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(
          mapEntriesAsync(pairs, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<[string, string][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesAsync(readonlyPairs, String)).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(mapEntriesAsync(map, String)).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(mapEntriesAsync(Object.entries(record), String)).toEqualTypeOf<Promise<[string, string][]>>()
        expectTypeOf(mapEntriesAsync(generator, String)).toEqualTypeOf<Promise<[string, string][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntriesAsync(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesAsync(pairs, String, { concurrency: 2 })).toEqualTypeOf<
          Promise<[string, string][]>
        >()
        expectTypeOf(mapEntriesAsync(pairs, String, {})).toEqualTypeOf<Promise<[string, string][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntriesAsync([1, 2], String)
        // @ts-expect-error a mapper gets no stop context
        mapEntriesAsync(pairs, withStop)
        // @ts-expect-error concurrency is a number
        mapEntriesAsync(pairs, String, { concurrency: '2' })
      })
    })
  })
})
