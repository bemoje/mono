import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceRightSet } from '../reduceRightSet'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceRightSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceRightSet(new Set([1, 2, 3]), (sum, value) => {
          return sum + value
        }),
        6,
        'with no first value'
      )
      assert.strictEqual(
        reduceRightSet(
          new Set([1, 2, 3]),
          (text, value) => {
            return `${text}${value}`
          },
          ''
        ),
        '321',
        'with a first value'
      )
    }).not.toThrow()
  })
  it('should reduce from the last value to the first', () => {
    const input = new Set([1, 2, 3])
    const seen: number[] = []
    const result = reduceRightSet(input, (accumulator, value) => {
      seen.push(value)
      return accumulator * 10 + value
    })
    expect(result).toBe(321)
    expect(seen).toEqual([2, 1])
  })
  it('should hand the reducer (accumulator, value, value, set)', () => {
    const input = new Set([1, 2, 3])
    const calls: unknown[][] = []
    const result = reduceRightSet(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 3, 3, input],
      [3, 2, 2, input],
      [5, 1, 1, input],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceRightSet(set, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceRightSet(set, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightSet(readonlySet, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceRightSet(ids, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightSet(set, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return accumulator
        })
        reduceRightSet(
          set,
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
        // @ts-expect-error an array is no Set
        reduceRightSet([1], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightSet(set, toText)
        // @ts-expect-error a sync form takes no promise
        reduceRightSet(set, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceRightSet(set, toText, '', { concurrency: 2 })
      })
    })
  })
})
