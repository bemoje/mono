import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortMap } from '../sortMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const compareText: (a: number, b: number) => string
declare const compareLater: (a: number, b: number) => Promise<number>

describe(sortMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...sortMap(
            new Map([
              ['a', 3],
              ['b', 1],
            ])
          ),
        ],
        [
          ['b', 1],
          ['a', 3],
        ],
        'by the values'
      )
      assert.deepStrictEqual(
        [
          ...sortMap(
            new Map([
              ['a', 1],
              ['b', 3],
            ]),
            (x, y) => {
              return y - x
            }
          ),
        ],
        [
          ['b', 3],
          ['a', 1],
        ],
        'by a comparator'
      )
    }).not.toThrow()
  })
  it('should give a Map ordered by its values', () => {
    const input = new Map([
      ['a', 2],
      ['b', 3],
      ['c', 1],
    ])
    const result = sortMap(input, (x, y) => {
      return x - y
    })
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['c', 1],
      ['a', 2],
      ['b', 3],
    ])
    expect(result).not.toBe(input)
    expect([...input.keys()]).toEqual(['a', 'b', 'c'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortMap(map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMap(map, (a, b) => {
            return a - b
          })
        ).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortMap(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMap(ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortMap(map, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<number>()
          expectTypeOf(b).toEqualTypeOf<number>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        sortMap([['a', 1]])
        // @ts-expect-error the comparator gives a number
        sortMap(map, compareText)
        // @ts-expect-error a comparator is never awaited
        sortMap(map, compareLater)
        // @ts-expect-error it takes no options
        sortMap(map, undefined, { concurrency: 2 })
      })
    })
  })
})
