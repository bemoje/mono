import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapMap } from '../flatMapMap'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const pairs: [string, number][]
declare const toPairs: (value: number, key: string) => [string, boolean][]
declare const giveNumbers: () => number[]
declare const givePairsLater: () => Promise<[string, number][]>

describe(flatMapMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...flatMapMap(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            (value, key) => {
              return [[key + key, value]]
            }
          ),
        ],
        [
          ['aa', 1],
          ['bb', 2],
        ],
        'pairs'
      )
    }).not.toThrow()
  })
  it('should give a Map of the pairs the mapper gives, a later key over an earlier one', () => {
    const result = flatMapMap(
      new Map([
        ['a', 1],
        ['b', 2],
      ]),
      (value, key) => {
        return [
          ['x', value],
          [`${key}!`, value],
        ]
      }
    )
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['x', 2],
      ['a!', 1],
      ['b!', 2],
    ])
  })
  it('should hand the callback the map', () => {
    const map = new Map([['a', 1]])
    const calls: unknown[][] = []
    flatMapMap(map, (...args) => {
      calls.push(args)
      return []
    })
    expect(calls).toEqual([[1, 'a', map]])
    expect(calls[0][2]).toBe(map)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapMap(map, (value, key) => {
            return [[key, String(value)]]
          })
        ).toEqualTypeOf<Map<string, string>>()
        expectTypeOf(
          flatMapMap(map, (value, key) => {
            return new Map([[value, key]])
          })
        ).toEqualTypeOf<Map<number, string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapMap(readonlyMap, toPairs)).toEqualTypeOf<Map<string, boolean>>()
        expectTypeOf(flatMapMap(ages, toPairs)).toEqualTypeOf<Map<string, boolean>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapMap(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        flatMapMap(pairs, toPairs)
        // @ts-expect-error the mapper gives pairs
        flatMapMap(map, giveNumbers)
        // @ts-expect-error a sync form takes no promise
        flatMapMap(map, givePairsLater)
        // @ts-expect-error it takes no options
        flatMapMap(map, toPairs, { concurrency: 2 })
      })
    })
  })
})
