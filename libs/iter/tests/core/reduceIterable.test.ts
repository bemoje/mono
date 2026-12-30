import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceIterable } from '../../src/core/reduceIterable'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceIterable([1, 2, 3], (sum, value) => {
          return sum + value
        }),
        6,
        'with no first value'
      )
      assert.strictEqual(
        reduceIterable(
          [1, 2, 3],
          (text, value) => {
            return `${text}${value}`
          },
          ''
        ),
        '123',
        'with a first value'
      )
    }).not.toThrow()
  })
  it('should hand the reducer (accumulator, value, index)', () => {
    const input = new Set([1, 2, 3])
    const calls: unknown[][] = []
    const result = reduceIterable(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 0],
      [1, 2, 1],
      [3, 3, 2],
    ])
  })
  it('should hand the second value index 1 with no first value', () => {
    const input = new Set([1, 2, 3])
    const calls: unknown[][] = []
    const result = reduceIterable(input, (...args) => {
      calls.push(args)
      return args[0] + args[1]
    })
    expect(result).toBe(6)
    expect(calls).toEqual([
      [1, 2, 1],
      [3, 3, 2],
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceIterable(numbers, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceIterable(numbers, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceIterable([1, 2] as const, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<1 | 2>()
        expectTypeOf(
          reduceIterable(set, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceIterable(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceIterable(numbers, (accumulator, value, index) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return accumulator
        })
        reduceIterable(
          numbers,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        reduceIterable(1, add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceIterable(numbers, toText)
        // @ts-expect-error a sync form takes no promise
        reduceIterable(numbers, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceIterable(numbers, toText, '', { concurrency: 2 })
      })
    })
  })
})
