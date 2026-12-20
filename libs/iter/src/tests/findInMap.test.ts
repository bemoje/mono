import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findInMap } from '../findInMap'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const keep: () => boolean
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findInMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findInMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 0
          }
        ),
        1,
        'the first'
      )
      assert.strictEqual(
        findInMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 2
          }
        ),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should hand the callback the map', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const calls: unknown[][] = []
    const result = findInMap(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findInMap(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findInMap(map, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findInMap(readonlyMap, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findInMap(ages, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findInMap(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        findInMap([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        findInMap(map, giveText)
        // @ts-expect-error a sync form takes no promise
        findInMap(map, givePromise)
        // @ts-expect-error it takes no options
        findInMap(map, keep, { concurrency: 2 })
      })
    })
  })
})
