import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyMap } from '../everyMap'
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

describe(everyMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        everyMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 0
          }
        ),
        true,
        'all above 0'
      )
      assert.strictEqual(
        everyMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 1
          }
        ),
        false,
        'not all above 1'
      )
    }).not.toThrow()
  })

  it('should hand the callback the map', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const calls: unknown[][] = []
    const result = everyMap(input, (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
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
          everyMap(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyMap(readonlyMap, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyMap(ages, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyMap(map, (value, key, container) => {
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
        everyMap([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        everyMap(map, giveText)
        // @ts-expect-error a sync form takes no promise
        everyMap(map, givePromise)
        // @ts-expect-error it takes no options
        everyMap(map, keep, { concurrency: 2 })
      })
    })
  })
})
