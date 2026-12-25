import assert from 'node:assert'
import { expect } from 'vitest'
import { concatMaps } from './concatMaps'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages

describe(concatMaps.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        [
          ...concatMaps(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            new Map([
              ['b', 3],
              ['c', 4],
            ])
          ),
        ],
        [
          ['a', 1],
          ['b', 3],
          ['c', 4],
        ],
        'a later key over an earlier one'
      )
    }).not.toThrow()
  })
  it('should give a Map of the entries of each, a later key over an earlier one in its place', () => {
    const result = concatMaps(
      new Map([
        ['a', 1],
        ['b', 2],
      ]),
      new Map([
        ['b', 3],
        ['c', 4],
      ]),
      new Map([['a', 5]])
    )
    expect([...result]).toEqual([
      ['a', 5],
      ['b', 3],
      ['c', 4],
    ])
    expect([...concatMaps<string, number>()]).toEqual([])
  })
  it('should give a new Map and leave the inputs unchanged', () => {
    const first = new Map([['a', 1]])
    const second = new Map([['a', 2]])
    const result = concatMaps(first, second)
    expect(result).toBeInstanceOf(Map)
    expect(result).not.toBe(first)
    expect([...first]).toEqual([['a', 1]])
    expect([...second]).toEqual([['a', 2]])
    expect(concatMaps(first)).not.toBe(first)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(concatMaps(map, map)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(concatMaps(map)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(concatMaps(map, readonlyMap, ages)).toEqualTypeOf<Map<string, number>>()
      })
    })

    it('should give the union of Maps of different types', () => {
      typeOnly(() => {
        expectTypeOf(concatMaps(map, new Map([[1, 'a']]))).toEqualTypeOf<Map<string | number, number | string>>()
        expectTypeOf(concatMaps<string | number, number | string>(map, new Map([[1, 'a']]))).toEqualTypeOf<
          Map<string | number, number | string>
        >()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        concatMaps(map, [['a', 1]])
        // @ts-expect-error an object is no Map
        concatMaps(map, { a: 1 })
      })
    })
  })
})
