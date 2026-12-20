import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIterable } from '../findIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const keep: () => boolean
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findIterable.name, () => {
  it.todo('examples')
  it.todo('should give the first value the predicate holds for')
  it.todo('should give undefined when it holds for none')
  it.todo('should hand the callback (value, index)')
  it.todo('should handle an empty input')
  it.todo('should start no callback once the answer is known')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findIterable(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findIterable([1, 2] as const, keep)).toEqualTypeOf<1 | 2 | undefined>()
        expectTypeOf(findIterable(set, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findIterable(generator, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findIterable('ab', keep)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        findIterable(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findIterable(mixed, giveText)
        // @ts-expect-error a sync form takes no promise
        findIterable(mixed, givePromise)
        // @ts-expect-error it takes no options
        findIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
