import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortAsyncIterableBy } from '../sortAsyncIterableBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const generator: AsyncGenerator<number>
declare const iterable: AsyncIterable<number>
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, ctx: { stop: () => void }) => number

describe(sortAsyncIterableBy.name, () => {
  it.todo('examples')
  it.todo('should read all of it and give an array ordered by what the selector gives, awaited')
  it.todo('should hand the callback (value, index)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortAsyncIterableBy(generator, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterableBy(generator, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterableBy(generator, async (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          sortAsyncIterableBy(generator, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortAsyncIterableBy(iterable, toNumber)).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortAsyncIterableBy(generator, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        sortAsyncIterableBy([1], toNumber)
        // @ts-expect-error a boolean is no rank
        sortAsyncIterableBy(generator, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortAsyncIterableBy(generator, withStop)
        // @ts-expect-error it takes no options
        sortAsyncIterableBy(generator, toNumber, { concurrency: 2 })
      })
    })
  })
})
