import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapSet } from '../flatMapSet'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const toTexts: (value: number) => string[]
declare const giveNumber: () => number
declare const giveTextsLater: () => Promise<string[]>

describe(flatMapSet.name, () => {
  it.todo('examples')
  it.todo('should give a Set of what the mapper gives, values that are the same as one')
  it.todo('should hand the callback (value, value, set)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapSet(new Set(['ab', 'cd']), (word) => {
            return word
          })
        ).toEqualTypeOf<Set<string>>()
        expectTypeOf(
          flatMapSet(set, (value) => {
            return [value, String(value)]
          })
        ).toEqualTypeOf<Set<number | string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapSet(readonlySet, toTexts)).toEqualTypeOf<Set<string>>()
        expectTypeOf(flatMapSet(ids, toTexts)).toEqualTypeOf<Set<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapSet(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        flatMapSet([1], toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapSet(set, giveNumber)
        // @ts-expect-error a sync form takes no promise
        flatMapSet(set, giveTextsLater)
        // @ts-expect-error it takes no options
        flatMapSet(set, toTexts, { concurrency: 2 })
      })
    })
  })
})
