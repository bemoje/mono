import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachEntries } from '../forEachEntries'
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
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachEntries.name, () => {
  it.todo('examples')
  it.todo('should hand the callback (value, key, entries), in order')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachEntries(pairs, visit)).toEqualTypeOf<void>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachEntries(readonlyPairs, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachEntries(map, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachEntries(Object.entries(record), (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachEntries(generator, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachEntries(pairs, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        forEachEntries([1, 2], visit)
        // @ts-expect-error the callback takes the values
        forEachEntries(pairs, visitText)
        // @ts-expect-error it takes no options
        forEachEntries(pairs, visit, { concurrency: 2 })
      })
    })
  })
})
