import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntriesKeys } from '../mapEntriesKeys'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>

describe(mapEntriesKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapEntriesKeys(
          [
            ['a', 1],
            ['b', 2],
            ['c', 3],
          ],
          (key) => {
            return key.toUpperCase()
          }
        ),
        [
          ['A', 1],
          ['B', 2],
          ['C', 3],
        ]
      )
    }).not.toThrow()
  })
  it('should give an array of new pairs of the mapped keys and their values', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const result = mapEntriesKeys(input, (key) => {
      return key.toUpperCase()
    })
    expect(result).toEqual([
      ['A', 1],
      ['B', 2],
      ['C', 3],
    ])
  })
  it('should hand the callback (key, value, entries)', () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    mapEntriesKeys(container, (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntriesKeys(pairs, (key) => {
            return key.length
          })
        ).toEqualTypeOf<[number, number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntriesKeys(readonlyPairs, String)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(mapEntriesKeys(map, String)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(mapEntriesKeys(Object.entries(record), String)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(mapEntriesKeys(generator, String)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntriesKeys(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntriesKeys([1, 2], String)

        // @ts-expect-error it takes no options
        mapEntriesKeys(pairs, String, { concurrency: 2 })
      })
    })
  })
})
