import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachIterableAsync } from '../forEachIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachIterableAsync.name, () => {
  it.todo('examples')
  it.todo('should hand the callback (value, index, ctx)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachIterableAsync(numbers, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachIterableAsync(numbers, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachIterableAsync(numbers, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachIterableAsync(numbers, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachIterableAsync([1, 2] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2>()
        })
        forEachIterableAsync(set, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachIterableAsync(generator, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachIterableAsync(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachIterableAsync(numbers, (value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachIterableAsync(numbers, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachIterableAsync(numbers, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        forEachIterableAsync(1, visit)
        // @ts-expect-error the callback takes the values
        forEachIterableAsync(numbers, visitText)
        // @ts-expect-error concurrency is a number
        forEachIterableAsync(numbers, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachIterableAsync(numbers, visit, { limit: 2 })
      })
    })
  })
})
