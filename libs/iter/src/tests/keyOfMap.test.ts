import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keyOfMap } from '../keyOfMap'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const pairs: [string, number][]

describe(keyOfMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        keyOfMap(
          new Map([
            ['a', 1],
            ['b', 2],
            ['c', 2],
          ]),
          2
        ),
        'b',
        'the first key'
      )
    }).not.toThrow()
  })
  it('should give the first key of the value in a Map', () => {
    expect(
      keyOfMap(
        new Map([
          ['a', 1],
          ['b', 2],
          ['c', 2],
        ]),
        2
      )
    ).toBe('b')
    expect(keyOfMap(new Map([['a', 1]]), 2)).toBeUndefined()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(keyOfMap(map, 7)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(keyOfMap(readonlyMap, 7)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOfMap(ages, 7)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        keyOfMap(pairs, 7)
        // @ts-expect-error the value is of the type of the values
        keyOfMap(map, 'a')
      })
    })
  })
})
