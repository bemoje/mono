import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachArrayAsync } from '../forEachArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachArrayAsync.name, () => {
  it.todo('examples')
  it.todo('should run the callback for each value and resolve once all are done')
  it.todo('should hand the callback (value, index, array, ctx)')
  it.todo('should await a callback that gives a promise')
  it.todo('should handle an empty input')
  it.todo('should run at most concurrency callbacks at once')
  it.todo('should start no callback after stop')
  it.todo('should start no callback after a stop before the first await, with no concurrency')
  it.todo('should reject when a callback rejects or throws, leaving no rejection unhandled')
  it.todo('should reject with a RangeError on a concurrency that is not a whole number above 0')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachArrayAsync(numbers, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachArrayAsync(numbers, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachArrayAsync(numbers, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachArrayAsync(numbers, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachArrayAsync(readonlyNumbers, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachArrayAsync([1, 2, 3] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2 | 3>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachArrayAsync(numbers, (value, index, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<readonly number[]>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachArrayAsync(numbers, (value, index, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachArrayAsync(numbers, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachArrayAsync(numbers, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        forEachArrayAsync(new Set([1]), visit)
        // @ts-expect-error the callback takes the values
        forEachArrayAsync(numbers, visitText)
        // @ts-expect-error concurrency is a number
        forEachArrayAsync(numbers, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachArrayAsync(numbers, visit, { limit: 2 })
      })
    })
  })
})
