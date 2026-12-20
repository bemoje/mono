import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceRightSet } from '../reduceRightSet'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceRightSet.name, () => {
  it.todo('examples')
  it.todo('should reduce from the last value to the first')
  it.todo('should hand the reducer (accumulator, value, value, set)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceRightSet(set, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceRightSet(set, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightSet(readonlySet, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceRightSet(ids, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightSet(set, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return accumulator
        })
        reduceRightSet(
          set,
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
        // @ts-expect-error an array is no Set
        reduceRightSet([1], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightSet(set, toText)
        // @ts-expect-error a sync form takes no promise
        reduceRightSet(set, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceRightSet(set, toText, '', { concurrency: 2 })
      })
    })
  })
})
