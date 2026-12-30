import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInIterable } from '../../src/core/forEachInIterable'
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

describe(forEachInIterable.name, () => {
  it('examples', () => {
    expect(() => {
      const seen: string[] = []
      forEachInIterable(new Set(['a', 'b']), (letter, index) => {
        seen.push(`${index}${letter}`)
      })
      assert.deepStrictEqual(seen, ['0a', '1b'], 'value and index')
    }).not.toThrow()
  })
  it('should run the callback for each value, in order', () => {
    const seen: number[] = []
    forEachInIterable(
      (function* () {
        yield 3
        yield 1
        yield 2
      })(),
      (value) => {
        seen.push(value)
      }
    )
    expect(seen).toEqual([3, 1, 2])
  })
  it('should hand the callback (value, index)', () => {
    const calls: unknown[][] = []
    forEachInIterable(['a', 'b'], (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should handle an empty input', () => {
    const seen: unknown[] = []
    forEachInIterable([], (value) => {
      seen.push(value)
    })
    expect(seen).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachInIterable(numbers, visit)).toEqualTypeOf<void>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInIterable([1, 2] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2>()
        })
        forEachInIterable(set, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInIterable(generator, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        forEachInIterable(1, visit)
        // @ts-expect-error the callback takes the values
        forEachInIterable(numbers, visitText)
        // @ts-expect-error it takes no options
        forEachInIterable(numbers, visit, { concurrency: 2 })
      })
    })
  })
})
