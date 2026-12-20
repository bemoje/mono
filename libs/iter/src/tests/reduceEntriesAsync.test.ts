import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceEntriesAsync } from '../reduceEntriesAsync'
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
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceEntriesAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the reducer (accumulator, value, key, entries, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceEntriesAsync(pairs, add)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceEntriesAsync(pairs, toText, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceEntriesAsync(pairs, toTextLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(
          reduceEntriesAsync(pairs, async (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceEntriesAsync(readonlyPairs, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(map, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(Object.entries(record), (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceEntriesAsync(pairs, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return accumulator
        })
        reduceEntriesAsync(
          pairs,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceEntriesAsync(pairs, (accumulator, value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return accumulator
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          reduceEntriesAsync(
            pairs,
            (accumulator, value, key, container, ctx) => {
              ctx.stop()
              return accumulator
            },
            ''
          )
        ).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        reduceEntriesAsync([1, 2], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceEntriesAsync(pairs, toText)
        // @ts-expect-error it takes no options
        reduceEntriesAsync(pairs, toText, '', { concurrency: 2 })
      })
    })
  })
})
