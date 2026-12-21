import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastKeyInMap } from './findLastKeyInMap'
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

describe(findLastKeyInMap.name, () => {
  it('examples', () => {
    expect(() => {
      const ages = new Map([
        ['ann', 31],
        ['bo', 7],
        ['cy', 40],
      ])
      assert.strictEqual(
        findLastKeyInMap(ages, (age) => {
          return age > 18
        }),
        'cy',
        'the last'
      )
      assert.strictEqual(
        findLastKeyInMap(ages, (age) => {
          return age > 99
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should give the last key whose value the predicate holds for', () => {
    const first = {}
    const second = {}
    const input = new Map([
      [{}, 2],
      [first, 2],
      [second, 1],
    ])
    expect(
      findLastKeyInMap(input, (value) => {
        return value === 2
      })
    ).toBe(first)
  })

  it('should give a key that is falsy', () => {
    expect(
      findLastKeyInMap(
        new Map([
          [1, 'a'],
          [0, 'b'],
        ]),
        (value) => {
          return value === 'b'
        }
      )
    ).toBe(0)
  })

  it('should give undefined when it holds for none, and on an empty map', () => {
    expect(
      findLastKeyInMap(new Map([['a', 1]]), () => {
        return false
      })
    ).toBeUndefined()
    expect(
      findLastKeyInMap(new Map(), () => {
        return true
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, key, map) from the last entry down, and stop once it is found', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = findLastKeyInMap(input, (...args) => {
      calls.push(args)
      return args[0] === 2
    })
    expect(result).toBe('b')
    expect(calls).toEqual([
      [3, 'c', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyInMap(map, keep)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findLastKeyInMap(readonlyMap, keep)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findLastKeyInMap(ages, keep)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastKeyInMap(map, (value, key, container) => {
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
        findLastKeyInMap([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastKeyInMap(map, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastKeyInMap(map, givePromise)
        // @ts-expect-error it takes no options
        findLastKeyInMap(map, keep, { concurrency: 2 })
      })
    })
  })
})
