import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceSet } from '../reduceSet'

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

describe(reduceSet.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceSet(new Set([1, 2, 3]), (sum, value) => {
          return sum + value
        }),
        6,
        'with no first value'
      )
      assert.strictEqual(
        reduceSet(
          new Set([1, 2, 3]),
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
  it('should hand the reducer (accumulator, value, value, set)', () => {
    const input = new Set([1, 2, 3])
    const calls: unknown[][] = []
    const result = reduceSet(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 1, input],
      [1, 2, 2, input],
      [3, 3, 3, input],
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
        expectTypeOf(reduceSet(set, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceSet(set, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceSet(readonlySet, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceSet(ids, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceSet(set, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return accumulator
        })
        reduceSet(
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
        reduceSet([1], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceSet(set, toText)
        // @ts-expect-error a sync form takes no promise
        reduceSet(set, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceSet(set, toText, '', { concurrency: 2 })
      })
    })
  })
})
