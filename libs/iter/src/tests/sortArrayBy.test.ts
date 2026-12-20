import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortArrayBy } from '../sortArrayBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const toNumber: () => number
declare const toBoolean: () => boolean
declare const toLater: () => Promise<number>

describe(sortArrayBy.name, () => {
  it.todo('examples')
  it.todo('should order the values by what the selector gives')
  it.todo('should hand the callback (value, index, array)')
  it.todo('should call the selector once for each element')
  it.todo('should give a new array and leave the input unchanged')
  it.todo('should handle an empty input')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortArrayBy(numbers, (value) => {
            return value
          })
        ).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, String)).toEqualTypeOf<number[]>()
        expectTypeOf(sortArrayBy(numbers, BigInt)).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortArrayBy(numbers, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<number[]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayBy(readonlyNumbers, toNumber)).toEqualTypeOf<number[]>()
        expectTypeOf(
          sortArrayBy([2, 1] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<(2 | 1)[]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortArrayBy(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        sortArrayBy(new Set([1]), toNumber)
        // @ts-expect-error a boolean is no rank
        sortArrayBy(numbers, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortArrayBy(numbers, toLater)
        // @ts-expect-error it takes no options
        sortArrayBy(numbers, toNumber, { concurrency: 2 })
      })
    })
  })
})
