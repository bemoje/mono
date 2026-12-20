import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortMapByKey } from '../sortMapByKey'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const compareText: (a: string, b: string) => string
declare const compareLater: (a: string, b: string) => Promise<number>

describe(sortMapByKey.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...sortMapByKey(
            new Map([
              ['b', 1],
              ['a', 3],
            ])
          ),
        ],
        [
          ['a', 3],
          ['b', 1],
        ],
        'by the keys'
      )
      assert.deepStrictEqual(
        [
          ...sortMapByKey(
            new Map([
              ['a', 1],
              ['b', 3],
            ]),
            (x, y) => {
              return y.localeCompare(x)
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
  it('should give a Map ordered by its keys', () => {
    const input = new Map([
      ['c', 1],
      ['a', 2],
      ['b', 3],
    ])
    const result = sortMapByKey(input)
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['a', 2],
      ['b', 3],
      ['c', 1],
    ])
    expect(result).not.toBe(input)
    expect([...input.keys()]).toEqual(['c', 'a', 'b'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortMapByKey(map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMapByKey(map, (a, b) => {
            return a.localeCompare(b)
          })
        ).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortMapByKey(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMapByKey(ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortMapByKey(map, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<string>()
          expectTypeOf(b).toEqualTypeOf<string>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        sortMapByKey([['a', 1]])
        // @ts-expect-error the comparator gives a number
        sortMapByKey(map, compareText)
        // @ts-expect-error a comparator is never awaited
        sortMapByKey(map, compareLater)
        // @ts-expect-error it takes no options
        sortMapByKey(map, undefined, { concurrency: 2 })
      })
    })
  })
})
