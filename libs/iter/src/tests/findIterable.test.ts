import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIterable } from '../findIterable'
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

describe(findIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findIterable(new Set([1, 2]), (value) => {
          return value > 0
        }),
        1,
        'the first'
      )
      assert.strictEqual(
        findIterable(new Set([1, 2]), (value) => {
          return value > 2
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should give the first value the predicate holds for', () => {
    expect(
      findIterable([1, 5, 8], (value) => {
        return value > 4
      })
    ).toBe(5)
    expect(
      findIterable(new Set([1, 5, 8]), (value) => {
        return value > 4
      })
    ).toBe(5)
  })

  it('should give a value that is falsy', () => {
    expect(
      findIterable([1, 0, 2], (value) => {
        return value === 0
      })
    ).toBe(0)
  })

  it('should give undefined when it holds for none', () => {
    expect(
      findIterable([1, 5, 8], (value) => {
        return value > 8
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, index)', () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    const result = findIterable(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })

  it('should handle an empty input', () => {
    let called = false
    const result = findIterable([], () => {
      called = true
      return true
    })
    expect(result).toBeUndefined()
    expect(called).toBe(false)
  })

  it('should start no callback once the answer is known', () => {
    const read: number[] = []
    const seen: number[] = []
    function* numbers() {
      for (const value of [1, 2, 3, 4]) {
        read.push(value)
        yield value
      }
    }
    const result = findIterable(numbers(), (value) => {
      seen.push(value)
      return value === 2
    })
    expect(result).toBe(2)
    expect(seen).toEqual([1, 2])
    expect(read).toEqual([1, 2])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findIterable(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findIterable([1, 2] as const, keep)).toEqualTypeOf<1 | 2 | undefined>()
        expectTypeOf(findIterable(set, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findIterable(generator, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findIterable('ab', keep)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        findIterable(1, keep)
        // @ts-expect-error the predicate gives a boolean
        findIterable(mixed, giveText)
        // @ts-expect-error a sync form takes no promise
        findIterable(mixed, givePromise)
        // @ts-expect-error it takes no options
        findIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
