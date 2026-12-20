import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { lastKeyOfEntries } from '../lastKeyOfEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly ['a' | 'b', number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[number, string]>

describe(lastKeyOfEntries.name, () => {
  it.todo('examples')
  it.todo('should give the key of the last pair whose value is === the value')
  it.todo('should give undefined when no value is the value')
  it.todo('should leave the input unchanged')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfEntries(pairs, 1)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfEntries(readonlyPairs, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(lastKeyOfEntries(map, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOfEntries(Object.entries(record), 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOfEntries(generator, 'x')).toEqualTypeOf<number | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        lastKeyOfEntries([1, 2], 1)
        // @ts-expect-error the value is of the type of the values
        lastKeyOfEntries(pairs, 'a')
      })
    })
  })
})
