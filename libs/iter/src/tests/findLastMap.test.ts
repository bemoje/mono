import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastMap } from '../findLastMap'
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

describe(findLastMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 0
          }
        ),
        2,
        'the last'
      )
      assert.strictEqual(
        findLastMap(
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
    const result = findLastMap(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
    expect(calls).toEqual([
      [2, 'b', input],
      [1, 'a', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastMap(map, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastMap(map, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastMap(readonlyMap, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastMap(ages, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastMap(map, (value, key, container) => {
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
        findLastMap([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastMap(map, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastMap(map, givePromise)
        // @ts-expect-error it takes no options
        findLastMap(map, keep, { concurrency: 2 })
      })
    })
  })
})
