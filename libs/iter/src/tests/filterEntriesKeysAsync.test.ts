import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterEntriesKeysAsync } from '../filterEntriesKeysAsync'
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

describe(filterEntriesKeysAsync.name, () => {
  it.todo('examples')
  it.todo('should give an array of new pairs of the kept keys')
  it.todo('should hand the callback (key, value, entries, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeysAsync(pairs, (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
        expectTypeOf(
          filterEntriesKeysAsync(pairs, async (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeysAsync(pairs, (key): key is 'a' => {
            return key === 'a'
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesKeysAsync(readonlyPairs, keep)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(filterEntriesKeysAsync(map, keep)).toEqualTypeOf<Promise<[string, number][]>>()
        expectTypeOf(filterEntriesKeysAsync(Object.entries(record), keep)).toEqualTypeOf<
          Promise<[string, number][]>
        >()
        expectTypeOf(filterEntriesKeysAsync(generator, keep)).toEqualTypeOf<Promise<[string, number][]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterEntriesKeysAsync(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly ['a' | 'b', number]>>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeysAsync(pairs, async (key, value, entries, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesKeysAsync(pairs, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<['a' | 'b', number][]>
        >()
        expectTypeOf(filterEntriesKeysAsync(pairs, keep, {})).toEqualTypeOf<Promise<['a' | 'b', number][]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        filterEntriesKeysAsync([1, 2], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterEntriesKeysAsync(pairs, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterEntriesKeysAsync(pairs, keep, { concurrency: '2' })
      })
    })
  })
})
