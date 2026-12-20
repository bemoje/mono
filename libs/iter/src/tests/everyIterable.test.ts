import { describe } from 'vitest'
import { everyIterable } from '../everyIterable'
import { expectTypeOf } from 'vitest'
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

describe(everyIterable.name, () => {
  it.todo('examples')
  it.todo('should give whether the predicate holds for every value')
  it.todo('should hand the callback (value, index)')
  it.todo('should give true for an empty input')
  it.todo('should start no callback once one gives false')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyIterable([1, 2] as const, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyIterable(set, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyIterable(generator, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyIterable('ab', keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        everyIterable(1, keep)
        // @ts-expect-error the predicate gives a boolean
        everyIterable(mixed, giveText)
        // @ts-expect-error a sync form takes no promise
        everyIterable(mixed, givePromise)
        // @ts-expect-error it takes no options
        everyIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
