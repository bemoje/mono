import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someInIterable } from '../../src/core/someInIterable'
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

describe(someInIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        someInIterable(new Set([1, 2]), (value) => {
          return value > 1
        }),
        true,
        'one above 1'
      )
      assert.strictEqual(
        someInIterable(new Set([1, 2]), (value) => {
          return value > 2
        }),
        false,
        'none above 2'
      )
    }).not.toThrow()
  })

  it('should give whether the predicate holds for any value', () => {
    expect(
      someInIterable([1, 2, 3], (value) => {
        return value > 2
      })
    ).toBe(true)
    expect(
      someInIterable(new Set([1, 2, 3]), (value) => {
        return value > 3
      })
    ).toBe(false)
  })

  it('should hand the callback (value, index)', () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    const result = someInIterable(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should give false for an empty input', () => {
    let called = false
    const result = someInIterable([], () => {
      called = true
      return true
    })
    expect(result).toBe(false)
    expect(called).toBe(false)
  })

  it('should start no callback once one gives true', () => {
    const read: number[] = []
    const seen: number[] = []
    function* numbers() {
      for (const value of [1, 2, 3, 4]) {
        read.push(value)
        yield value
      }
    }
    const result = someInIterable(numbers(), (value) => {
      seen.push(value)
      return value === 2
    })
    expect(result).toBe(true)
    expect(seen).toEqual([1, 2])
    expect(read).toEqual([1, 2])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          someInIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someInIterable([1, 2] as const, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someInIterable(set, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someInIterable(generator, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someInIterable('ab', keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someInIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        someInIterable(1, keep)
        // @ts-expect-error the predicate gives a boolean
        someInIterable(mixed, giveText)
        // @ts-expect-error a sync form takes no promise
        someInIterable(mixed, givePromise)
        // @ts-expect-error it takes no options
        someInIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
