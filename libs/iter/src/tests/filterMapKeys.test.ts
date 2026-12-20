import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterMapKeys } from '../filterMapKeys'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<'ann' | 'bo', number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const keep: () => boolean

describe(filterMapKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filterMapKeys(
          new Map([
            ['a', 1],
            ['b', 2],
            ['c', 3],
          ]),
          (key) => {
            return key !== 'a'
          }
        ),
        new Map([
          ['b', 2],
          ['c', 3],
        ])
      )
    }).not.toThrow()
  })
  it('should give a Map of the kept entries', () => {
    const result = filterMapKeys(
      new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      (key) => {
        return key !== 'a'
      }
    )
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['b', 2],
      ['c', 3],
    ])
  })
  it('should hand the callback the map', () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    filterMapKeys(container, (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapKeys(map, (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<Map<'ann' | 'bo', number>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterMapKeys(map, (key): key is 'ann' => {
            return key === 'ann'
          })
        ).toEqualTypeOf<Map<'ann', number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterMapKeys(readonlyMap, keep)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filterMapKeys(ages, keep)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterMapKeys(map, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<'ann' | 'bo'>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<'ann' | 'bo', number>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        filterMapKeys([['a', 1]], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterMapKeys(map, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterMapKeys(map, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterMapKeys(map, keep, { concurrency: 2 })
      })
    })
  })
})
