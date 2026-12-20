import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceMap } from '../reduceMap'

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

describe(reduceMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceMap(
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
        reduceMap(
          new Map([
            ['ann', 31],
            ['bo', 7],
          ]),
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
  it('should hand the reducer (accumulator, value, key, map)', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = reduceMap(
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

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceMap(map, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceMap(map, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceMap(readonlyMap, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceMap(ages, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceMap(map, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return accumulator
        })
        reduceMap(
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
        reduceMap([['a', 1]], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceMap(map, toText)
        // @ts-expect-error a sync form takes no promise
        reduceMap(map, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceMap(map, toText, '', { concurrency: 2 })
      })
    })
  })
})
