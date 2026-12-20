import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortEntriesByKey } from '../sortEntriesByKey'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const compareText: (a: string, b: string) => string
declare const compareLater: (a: string, b: string) => Promise<number>

describe(sortEntriesByKey.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sortEntriesByKey([
          ['b', 1],
          ['a', 3],
        ]),
        [
          ['a', 3],
          ['b', 1],
        ],
        'by the keys'
      )
      assert.deepStrictEqual(
        sortEntriesByKey(
          new Map([
            ['a', 1],
            ['b', 3],
          ]),
          (x, y) => {
            return y.localeCompare(x)
          }
        ),
        [
          ['b', 3],
          ['a', 1],
        ],
        'by a comparator'
      )
    }).not.toThrow()
  })
  it('should give the pairs ordered by their keys', () => {
    const entries: [number, string][] = [
      [2, 'a'],
      [3, 'b'],
      [1, 'c'],
    ]
    expect(
      sortEntriesByKey(entries, (x, y) => {
        return x - y
      })
    ).toEqual([
      [1, 'c'],
      [2, 'a'],
      [3, 'b'],
    ])
    expect(
      sortEntriesByKey(entries, (x, y) => {
        return y - x
      })
    ).toEqual([
      [3, 'b'],
      [2, 'a'],
      [1, 'c'],
    ])
  })
  it('should order the keys as toSorted does with no comparator', () => {
    const entries: [number | undefined, string][] = [
      [10, 'a'],
      [undefined, 'b'],
      [9, 'c'],
      [1, 'd'],
    ]
    expect(sortEntriesByKey(entries)).toEqual([
      [1, 'd'],
      [10, 'a'],
      [9, 'c'],
      [undefined, 'b'],
    ])
  })
  it('should give new pairs and leave the input unchanged', () => {
    const entries: [number, string][] = [
      [2, 'a'],
      [1, 'b'],
    ]
    const result = sortEntriesByKey(entries)
    expect(result[0]).not.toBe(entries[1])
    expect(entries).toEqual([
      [2, 'a'],
      [1, 'b'],
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(sortEntriesByKey(pairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(
          sortEntriesByKey(pairs, (a, b) => {
            return a.localeCompare(b)
          })
        ).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortEntriesByKey(readonlyPairs)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesByKey(map)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesByKey(Object.entries(record))).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesByKey(generator)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortEntriesByKey(pairs, (a, b) => {
          expectTypeOf(a).toEqualTypeOf<string>()
          expectTypeOf(b).toEqualTypeOf<string>()
          return 0
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error values are no pairs
        sortEntriesByKey([1, 2])
        // @ts-expect-error the comparator gives a number
        sortEntriesByKey(pairs, compareText)
        // @ts-expect-error a comparator is never awaited
        sortEntriesByKey(pairs, compareLater)
        // @ts-expect-error it takes no options
        sortEntriesByKey(pairs, undefined, { concurrency: 2 })
      })
    })
  })
})
