import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findKeyInMap } from './findKeyInMap'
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

describe(findKeyInMap.name, () => {
  it('examples', () => {
    expect(() => {
      const ages = new Map([
        ['ann', 31],
        ['bo', 7],
        ['cy', 40],
      ])
      assert.strictEqual(
        findKeyInMap(ages, (age) => {
          return age > 18
        }),
        'ann',
        'the first'
      )
      assert.strictEqual(
        findKeyInMap(ages, (age) => {
          return age > 99
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should give the first key whose value the predicate holds for', () => {
    const first = {}
    const second = {}
    const input = new Map([
      [first, 1],
      [second, 2],
      [{}, 2],
    ])
    expect(
      findKeyInMap(input, (value) => {
        return value === 2
      })
    ).toBe(second)
  })

  it('should give a key that is falsy', () => {
    expect(
      findKeyInMap(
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
      findKeyInMap(new Map([['a', 1]]), () => {
        return false
      })
    ).toBeUndefined()
    expect(
      findKeyInMap(new Map(), () => {
        return true
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, key, map) and read no further once it is found', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = findKeyInMap(input, (...args) => {
      calls.push(args)
      return args[0] === 2
    })
    expect(result).toBe('b')
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findKeyInMap(map, keep)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findKeyInMap(readonlyMap, keep)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findKeyInMap(ages, keep)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findKeyInMap(map, (value, key, container) => {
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
        findKeyInMap([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        findKeyInMap(map, giveText)
        // @ts-expect-error a sync form takes no promise
        findKeyInMap(map, givePromise)
        // @ts-expect-error it takes no options
        findKeyInMap(map, keep, { concurrency: 2 })
      })
    })
  })
})
