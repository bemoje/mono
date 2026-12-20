import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapEntries } from '../mapEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>

describe(mapEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        mapEntries(
          [
            ['a', 1],
            ['b', 2],
            ['c', 3],
          ],
          (value) => {
            return value * 10
          }
        ),
        [
          ['a', 10],
          ['b', 20],
          ['c', 30],
        ]
      )
    }).not.toThrow()
  })
  it('should give an array of new pairs of the mapped values and their keys', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const result = mapEntries(input, (value) => {
      return value * 10
    })
    expect(result).toEqual([
      ['a', 10],
      ['b', 20],
      ['c', 30],
    ])
  })
  it('should hand the callback (value, key, entries)', () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    mapEntries(container, (...args) => {
      seen.push(args)
      return args[0]
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual([1, 'a'])
    expect(seen[0][2]).toBe(container)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapEntries(pairs, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<[string, string][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapEntries(readonlyPairs, String)).toEqualTypeOf<[string, string][]>()
        expectTypeOf(mapEntries(map, String)).toEqualTypeOf<[string, string][]>()
        expectTypeOf(mapEntries(Object.entries(record), String)).toEqualTypeOf<[string, string][]>()
        expectTypeOf(mapEntries(generator, String)).toEqualTypeOf<[string, string][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapEntries(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        mapEntries([1, 2], String)

        // @ts-expect-error it takes no options
        mapEntries(pairs, String, { concurrency: 2 })
      })
    })
  })
})
