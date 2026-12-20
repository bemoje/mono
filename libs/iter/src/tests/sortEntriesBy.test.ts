import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortEntriesBy } from '../sortEntriesBy'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const toNumber: () => number
declare const toBoolean: () => boolean
declare const toLater: () => Promise<number>

describe(sortEntriesBy.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        sortEntriesBy(
          [
            ['a', 'ccc'],
            ['b', 'a'],
          ],
          (word) => {
            return word.length
          }
        ),
        [
          ['b', 'a'],
          ['a', 'ccc'],
        ],
        'by the value'
      )
      assert.deepStrictEqual(
        sortEntriesBy(
          new Map([
            ['b', 1],
            ['a', 2],
          ]),
          (value, key) => {
            return key
          }
        ),
        [
          ['a', 2],
          ['b', 1],
        ],
        'by the key'
      )
    }).not.toThrow()
  })
  it('should give new pairs ordered by what the selector gives', () => {
    const entries: [string, number][] = [
      ['a', 2],
      ['b', 3],
      ['c', 1],
    ]
    const result = sortEntriesBy(entries, (value) => {
      return value
    })
    expect(result).toEqual([
      ['c', 1],
      ['a', 2],
      ['b', 3],
    ])
    expect(result[0]).not.toBe(entries[2])
    expect(entries).toEqual([
      ['a', 2],
      ['b', 3],
      ['c', 1],
    ])
  })
  it('should hand the callback (value, key, entries)', () => {
    const entries: [string, number][] = [['a', 1]]
    const calls: unknown[][] = []
    sortEntriesBy(entries, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([[1, 'a', entries]])
    expect(calls[0][2]).toBe(entries)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortEntriesBy(pairs, (value) => {
            return value
          })
        ).toEqualTypeOf<[string, number][]>()
        expectTypeOf(
          sortEntriesBy(pairs, (value, key) => {
            return key
          })
        ).toEqualTypeOf<[string, number][]>()
        expectTypeOf(
          sortEntriesBy(pairs, (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<[string, number][]>()
        expectTypeOf(
          sortEntriesBy(pairs, (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortEntriesBy(readonlyPairs, toNumber)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesBy(map, toNumber)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesBy(Object.entries(record), toNumber)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(sortEntriesBy(generator, toNumber)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortEntriesBy(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number]>>()
          return value
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error values are no pairs
        sortEntriesBy([1, 2], toNumber)
        // @ts-expect-error a boolean is no rank
        sortEntriesBy(pairs, toBoolean)
        // @ts-expect-error a sync form takes no promise
        sortEntriesBy(pairs, toLater)
        // @ts-expect-error it takes no options
        sortEntriesBy(pairs, toNumber, { concurrency: 2 })
      })
    })
  })
})
