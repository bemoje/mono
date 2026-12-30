import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInIterableAsync } from '../../src/core/forEachInIterableAsync'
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

describe(forEachInIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const seen: string[] = []
        await forEachInIterableAsync(new Set(['a', 'b']), async (letter, index) => {
          seen.push(`${index}${letter}`)
        })
        assert.deepStrictEqual(seen, ['0a', '1b'], 'value and index')
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the callback (value, index, ctx)', async () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    await forEachInIterableAsync(input, (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      ['a', 0, { stop: expect.any(Function) }],
      ['b', 1, { stop: expect.any(Function) }],
    ])
  })

  it('should hand the options on', async () => {
    await expect(forEachInIterableAsync([1], String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachInIterableAsync(numbers, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInIterableAsync(numbers, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachInIterableAsync(numbers, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInIterableAsync(numbers, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInIterableAsync([1, 2] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2>()
        })
        forEachInIterableAsync(set, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInIterableAsync(generator, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInIterableAsync(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachInIterableAsync(numbers, (value, index, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachInIterableAsync(numbers, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachInIterableAsync(numbers, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        forEachInIterableAsync(1, visit)
        // @ts-expect-error the callback takes the values
        forEachInIterableAsync(numbers, visitText)
        // @ts-expect-error concurrency is a number
        forEachInIterableAsync(numbers, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachInIterableAsync(numbers, visit, { limit: 2 })
      })
    })
  })
})
