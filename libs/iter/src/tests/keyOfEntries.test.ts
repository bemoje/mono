import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keyOfEntries } from '../keyOfEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly ['a' | 'b', number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[number, string]>
declare const isOne: (value: number) => boolean

describe(keyOfEntries.name, () => {
  it.todo('examples')
  it.todo('should give the key of the first pair whose value is === the value')
  it.todo('should give undefined when no value is the value')
  it.todo('should never find NaN, and find 0 for -0')
  it.todo('should read no further once it is found')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(keyOfEntries(pairs, 1)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(keyOfEntries(readonlyPairs, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(keyOfEntries(map, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOfEntries(Object.entries(record), 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOfEntries(generator, 'x')).toEqualTypeOf<number | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        keyOfEntries([1, 2], 1)
        // @ts-expect-error the value is of the type of the values
        keyOfEntries(pairs, 'a')
        // @ts-expect-error it takes a value, not a predicate
        keyOfEntries(pairs, isOne)
      })
    })
  })
})
