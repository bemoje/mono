import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { lastKeyOfMap } from '../lastKeyOfMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const pairs: [string, number][]

describe(lastKeyOfMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        lastKeyOfMap(
          new Map([
            ['a', 1],
            ['b', 2],
            ['c', 2],
          ]),
          2
        ),
        'c',
        'the last key'
      )
    }).not.toThrow()
  })
  it('should give the last key of the value in a Map', () => {
    expect(
      lastKeyOfMap(
        new Map([
          ['a', 1],
          ['b', 2],
          ['c', 2],
        ]),
        2
      )
    ).toBe('c')
    expect(lastKeyOfMap(new Map([['a', 1]]), 2)).toBeUndefined()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfMap(map, 7)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfMap(readonlyMap, 7)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOfMap(ages, 7)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        lastKeyOfMap(pairs, 7)
        // @ts-expect-error the value is of the type of the values
        lastKeyOfMap(map, 'a')
      })
    })
  })
})
