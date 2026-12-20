import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someMap } from '../someMap'
import { expectTypeOf } from 'vitest'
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

describe(someMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        someMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 1
          }
        ),
        true,
        'one above 1'
      )
      assert.strictEqual(
        someMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 2
          }
        ),
        false,
        'none above 2'
      )
    }).not.toThrow()
  })

  it('should hand the callback the map', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const calls: unknown[][] = []
    const result = someMap(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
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
          someMap(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someMap(readonlyMap, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someMap(ages, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someMap(map, (value, key, container) => {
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
        someMap([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        someMap(map, giveText)
        // @ts-expect-error a sync form takes no promise
        someMap(map, givePromise)
        // @ts-expect-error it takes no options
        someMap(map, keep, { concurrency: 2 })
      })
    })
  })
})
