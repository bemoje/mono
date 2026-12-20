import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { toObjectIterable } from '../toObjectIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const named: ['name' | 'age', string | number][]
declare const numbered: [number, string][]
declare const readonlyPairs: readonly (readonly ['a' | 'b', number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>

describe(toObjectIterable.name, () => {
  it.todo('examples')
  it.todo('should give an object of the pairs, a later key over an earlier one')
  it.todo('should keep an own __proto__ key as an own key')
  it.todo('should keep a symbol key, and make any other key its string')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(toObjectIterable(pairs)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObjectIterable(named)).toEqualTypeOf<Record<'name' | 'age', string | number>>()
        expectTypeOf(toObjectIterable(numbered)).toEqualTypeOf<Record<string, string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(toObjectIterable(readonlyPairs)).toEqualTypeOf<Record<'a' | 'b', number>>()
        expectTypeOf(toObjectIterable(map)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObjectIterable(Object.entries(record))).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObjectIterable(generator)).toEqualTypeOf<Record<string, number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        toObjectIterable([1, 2])
        // @ts-expect-error a number is not iterable
        toObjectIterable(1)
      })
    })
  })
})
