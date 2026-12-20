import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceRightMap } from '../reduceRightMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceRightMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceRightMap(
          new Map([
            ['ann', 31],
            ['bo', 7],
          ]),
          (sum, age) => {
            return sum + age
          }
        ),
        38,
        'with no first value'
      )
      assert.strictEqual(
        reduceRightMap(
          new Map([
            ['ann', 31],
            ['bo', 7],
          ]),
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
  it('should reduce from the last entry to the first', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const seen: number[] = []
    const result = reduceRightMap(input, (accumulator, value) => {
      seen.push(value)
      return accumulator * 10 + value
    })
    expect(result).toBe(321)
    expect(seen).toEqual([2, 1])
  })
  it('should hand the reducer (accumulator, value, key, map)', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = reduceRightMap(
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
        expectTypeOf(reduceRightMap(map, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceRightMap(map, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightMap(readonlyMap, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceRightMap(ages, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightMap(map, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return accumulator
        })
        reduceRightMap(
          map,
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
        // @ts-expect-error pairs are no Map
        reduceRightMap([['a', 1]], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightMap(map, toText)
        // @ts-expect-error a sync form takes no promise
        reduceRightMap(map, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceRightMap(map, toText, '', { concurrency: 2 })
      })
    })
  })
})
