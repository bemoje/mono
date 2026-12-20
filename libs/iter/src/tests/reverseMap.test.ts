import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reverseMap } from '../reverseMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages

describe(reverseMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...reverseMap(
            new Map([
              ['a', 1],
              ['b', 2],
            ])
          ),
        ],
        [
          ['b', 2],
          ['a', 1],
        ],
        'reversed'
      )
    }).not.toThrow()
  })
  it('should give a Map in the opposite order', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const result = reverseMap(input)
    expect(result).toBeInstanceOf(Map)
    expect([...result]).toEqual([
      ['c', 3],
      ['b', 2],
      ['a', 1],
    ])
    expect(result).not.toBe(input)
    expect([...input.keys()]).toEqual(['a', 'b', 'c'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reverseMap(map)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(reverseMap(readonlyMap)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(reverseMap(ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        reverseMap([['a', 1]])
        // @ts-expect-error it takes no callback
        reverseMap(map, String)
      })
    })
  })
})
