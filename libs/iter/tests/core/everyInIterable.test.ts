import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInIterable } from '../../src/core/everyInIterable'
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

describe(everyInIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        everyInIterable(new Set([1, 2]), (value) => {
          return value > 0
        }),
        true,
        'all above 0'
      )
      assert.strictEqual(
        everyInIterable(new Set([1, 2]), (value) => {
          return value > 1
        }),
        false,
        'not all above 1'
      )
    }).not.toThrow()
  })

  it('should give whether the predicate holds for every value', () => {
    expect(
      everyInIterable([1, 2, 3], (value) => {
        return value > 0
      })
    ).toBe(true)
    expect(
      everyInIterable(new Set([1, 2, 3]), (value) => {
        return value > 1
      })
    ).toBe(false)
  })

  it('should hand the callback (value, index)', () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    const result = everyInIterable(input, (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should give true for an empty input', () => {
    let called = false
    const result = everyInIterable([], () => {
      called = true
      return false
    })
    expect(result).toBe(true)
    expect(called).toBe(false)
  })

  it('should start no callback once one gives false', () => {
    const read: number[] = []
    const seen: number[] = []
    function* numbers() {
      for (const value of [1, 2, 3, 4]) {
        read.push(value)
        yield value
      }
    }
    const result = everyInIterable(numbers(), (value) => {
      seen.push(value)
      return value < 3
    })
    expect(result).toBe(false)
    expect(seen).toEqual([1, 2, 3])
    expect(read).toEqual([1, 2, 3])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          everyInIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInIterable([1, 2] as const, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyInIterable(set, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyInIterable(generator, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyInIterable('ab', keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        everyInIterable(1, keep)
        // @ts-expect-error the predicate gives a boolean
        everyInIterable(mixed, giveText)
        // @ts-expect-error a sync form takes no promise
        everyInIterable(mixed, givePromise)
        // @ts-expect-error it takes no options
        everyInIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
