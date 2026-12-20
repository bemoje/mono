import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceEntries } from '../reduceEntries'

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

describe(reduceEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceEntries(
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
        reduceEntries(
          [
            ['ann', 31],
            ['bo', 7],
          ],
          (text, age, name) => {
            return `${text}${name}:${age} `
          },
          ''
        ),
        'ann:31 bo:7 ',
        'with a first value'
      )
    }).not.toThrow()
  })
  it('should hand the reducer (accumulator, value, key, entries)', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const calls: unknown[][] = []
    const result = reduceEntries(
      input,
      (...args) => {
        calls.push(args)
        return args[0] + args[1]
      },
      0
    )
    expect(result).toBe(6)
    expect(calls).toEqual([
      [0, 1, 'a', input],
      [1, 2, 'b', input],
      [3, 3, 'c', input],
    ])
    expect(
      calls.every((call) => {
        return call[3] === input
      })
    ).toBe(true)
  })
  it('should start from the first value, not the first pair, with no first value', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const calls: unknown[][] = []
    const result = reduceEntries(input, (...args) => {
      calls.push(args)
      return args[0] + args[1]
    })
    expect(result).toBe(6)
    expect(calls).toEqual([
      [1, 2, 'b', input],
      [3, 3, 'c', input],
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
        expectTypeOf(reduceEntries(pairs, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceEntries(pairs, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceEntries(readonlyPairs, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceEntries(map, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceEntries(Object.entries(record), (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceEntries(generator, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceEntries(pairs, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return accumulator
        })
        reduceEntries(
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
        reduceEntries([1, 2], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceEntries(pairs, toText)
        // @ts-expect-error a sync form takes no promise
        reduceEntries(pairs, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceEntries(pairs, toText, '', { concurrency: 2 })
      })
    })
  })
})
