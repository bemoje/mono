import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortArrayByAsync } from '../sortArrayByAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => number

describe(sortArrayByAsync.name, () => {
  it.todo('examples')
  it.todo('should order the values by what the selector gives, awaited')
  it.todo('should hand the callback (value, index, array)')
  it.todo('should give a new array and leave the input unchanged')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortArrayByAsync(numbers, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(numbers, async (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync(numbers, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayByAsync(readonlyNumbers, toNumber)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortArrayByAsync([2, 1] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<(2 | 1)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortArrayByAsync(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortArrayByAsync(numbers, toNumber, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(sortArrayByAsync(numbers, toNumber, {})).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        sortArrayByAsync(new Set([1]), toNumber)
        // @ts-expect-error a boolean is no rank
        sortArrayByAsync(numbers, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortArrayByAsync(numbers, withStop)
        // @ts-expect-error concurrency is a number
        sortArrayByAsync(numbers, toNumber, { concurrency: '2' })
      })
    })
  })
})
