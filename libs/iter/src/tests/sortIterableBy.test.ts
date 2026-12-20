import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortIterableBy } from '../sortIterableBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const toNumber: () => number
declare const toBoolean: () => boolean
declare const toLater: () => Promise<number>

describe(sortIterableBy.name, () => {
  it.todo('examples')
  it.todo('should give an array ordered by what the selector gives')
  it.todo('should hand the callback (value, index)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortIterableBy(numbers, (value) => {
            return value
          })
        ).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy(numbers, String)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy(numbers, BigInt)).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortIterableBy(numbers, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          sortIterableBy([2, 1] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<(2 | 1)[]>()
        expectTypeOf(sortIterableBy(set, toNumber)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy(generator, toNumber)).toEqualTypeOf<number[]>()
        expectTypeOf(sortIterableBy('ba', toNumber)).toEqualTypeOf<string[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortIterableBy(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        sortIterableBy(1, toNumber)
        // @ts-expect-error a boolean is no rank
        sortIterableBy(numbers, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortIterableBy(numbers, toLater)
        // @ts-expect-error it takes no options
        sortIterableBy(numbers, toNumber, { concurrency: 2 })
      })
    })
  })
})
