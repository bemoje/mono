import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceRightEntries } from '../reduceRightEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceRightEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceRightEntries(
          [
            ['ann', 31],
            ['bo', 7],
          ],
          (sum, age) => {
            return sum + age
          }
        ),
        38,
        'with no first value'
      )
      assert.strictEqual(
        reduceRightEntries(
          [
            ['ann', 31],
            ['bo', 7],
          ],
          (text, age, name) => {
            return `${text}${name}:${age} `
          },
          ''
        ),
        'bo:7 ann:31 ',
        'with a first value'
      )
    }).not.toThrow()
  })
  it('should reduce from the last pair to the first, from the last value with no first value', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const seen: number[] = []
    const result = reduceRightEntries(input, (accumulator, value) => {
      seen.push(value)
      return accumulator * 10 + value
    })
    expect(result).toBe(321)
    expect(seen).toEqual([2, 1])
  })
  it('should hand the reducer (accumulator, value, key, entries)', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const calls: unknown[][] = []
    const result = reduceRightEntries(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 3, 'c', input],
      [3, 2, 'b', input],
      [5, 1, 'a', input],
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
        expectTypeOf(reduceRightEntries(pairs, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceRightEntries(pairs, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightEntries(readonlyPairs, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceRightEntries(map, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceRightEntries(Object.entries(record), (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceRightEntries(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightEntries(pairs, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return accumulator
        })
        reduceRightEntries(
          pairs,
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
        // @ts-expect-error numbers are no pairs
        reduceRightEntries([1, 2], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightEntries(pairs, toText)
        // @ts-expect-error a sync form takes no promise
        reduceRightEntries(pairs, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceRightEntries(pairs, toText, '', { concurrency: 2 })
      })
    })
  })
})
