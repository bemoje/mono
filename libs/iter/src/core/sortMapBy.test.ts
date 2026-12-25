import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortMapBy } from './sortMapBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const toNumber: () => number
declare const toObject: () => object
declare const toLater: () => Promise<number>

describe(sortMapBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...sortMapBy(
            new Map([
              ['a', 'ccc'],
              ['b', 'a'],
            ]),
            (word) => {
              return word.length
            }
          ),
        ],
        [
          ['b', 'a'],
          ['a', 'ccc'],
        ],
        'by the value'
      )
    }).not.toThrow()
  })
  it('should give a Map ordered by what the selector gives', () => {
    const input = new Map([
      ['a', 2],
      ['b', 3],
      ['c', 1],
    ])
    const result = sortMapBy(input, (value) => {
      return value
    })
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['c', 1],
      ['a', 2],
      ['b', 3],
    ])
    expect([...input.keys()]).toEqual(['a', 'b', 'c'])
  })
  it('should hand the callback the map', () => {
    const map = new Map([['a', 1]])
    const calls: unknown[][] = []
    sortMapBy(map, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([[1, 'a', map]])
    expect(calls[0][2]).toBe(map)
  })

  it('should order by a later key the entries that the earlier keys rank the same, each key as it says', () => {
    const map = new Map([
      ['b', 1],
      ['c', 2],
      ['a', 1],
    ])
    const calls: unknown[][] = []
    const result = sortMapBy(
      map,
      {
        by: (value) => {
          return value
        },
        descending: true,
      },
      (...args) => {
        calls.push(args)
        return args[1]
      }
    )
    expect([...result]).toEqual([
      ['c', 2],
      ['a', 1],
      ['b', 1],
    ])
    expect(calls).toEqual([
      [1, 'b', map],
      [2, 'c', map],
      [1, 'a', map],
    ])
  })

  it('should take the name of a property of the value as a key', () => {
    const map = new Map([
      ['x', { name: 'Bo', age: 7 }],
      ['y', { name: 'Ann', age: 31 }],
      ['z', { name: 'Ann', age: 5 }],
    ])
    expect([...sortMapBy(map, 'name', { by: 'age', numeric: true, descending: true }).keys()]).toEqual([
      'y',
      'z',
      'x',
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortMapBy(map, (value) => {
            return value
          })
        ).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMapBy(map, (value, key) => {
            return key
          })
        ).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMapBy(map, BigInt)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(
          sortMapBy(map, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortMapBy(readonlyMap, toNumber)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(sortMapBy(ages, toNumber)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortMapBy(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        sortMapBy([['a', 1]], toNumber)
        // @ts-expect-error an object has no string to be ordered by
        sortMapBy(map, toObject)
        // @ts-expect-error a sync form takes no promise
        sortMapBy(map, toLater)
        // @ts-expect-error it takes no options
        sortMapBy(map, toNumber, { concurrency: 2 })
      })
    })
  })
})
