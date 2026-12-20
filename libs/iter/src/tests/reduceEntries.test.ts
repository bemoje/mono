import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceEntries } from '../reduceEntries'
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

describe(reduceEntries.name, () => {
  it.todo('examples')
  it.todo('should hand the reducer (accumulator, value, key, entries)')
  it.todo('should start from the first value, not the first pair, with no first value')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceEntries(pairs, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceEntries(pairs, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceEntries(readonlyPairs, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceEntries(map, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceEntries(Object.entries(record), (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceEntries(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceEntries(pairs, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return accumulator
        })
        reduceEntries(
          pairs,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        reduceEntries([1, 2], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceEntries(pairs, toText)
        // @ts-expect-error a sync form takes no promise
        reduceEntries(pairs, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceEntries(pairs, toText, '', { concurrency: 2 })
      })
    })
  })
})
