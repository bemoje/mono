import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterEntriesKeys } from '../filterEntriesKeys'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: ['a' | 'b', number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const keep: () => boolean

describe(filterEntriesKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filterEntriesKeys(
          [
            ['a', 1],
            ['b', 2],
            ['c', 3],
          ],
          (key) => {
            return key !== 'a'
          }
        ),
        [
          ['b', 2],
          ['c', 3],
        ]
      )
    }).not.toThrow()
  })
  it('should give an array of new pairs of the kept keys', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const result = filterEntriesKeys(input, (key) => {
      return key !== 'a'
    })
    expect(result).toEqual([
      ['b', 2],
      ['c', 3],
    ])
    expect(result[0]).not.toBe(input[1])
  })
  it('should hand the callback (key, value, entries)', () => {
    const container = new Map([['a', 1]])
    const seen: unknown[][] = []
    filterEntriesKeys(container, (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 1])
    expect(seen[0][2]).toBe(container)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeys(pairs, (key, value) => {
            return value > 0
          })
        ).toEqualTypeOf<['a' | 'b', number][]>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterEntriesKeys(pairs, (key): key is 'a' => {
            return key === 'a'
          })
        ).toEqualTypeOf<['a', number][]>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(filterEntriesKeys(readonlyPairs, keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntriesKeys(map, keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntriesKeys(Object.entries(record), keep)).toEqualTypeOf<[string, number][]>()
        expectTypeOf(filterEntriesKeys(generator, keep)).toEqualTypeOf<[string, number][]>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterEntriesKeys(pairs, (key, value, entries) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly ['a' | 'b', number]>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        filterEntriesKeys([1, 2], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterEntriesKeys(pairs, () => {
          return 'yes'
        })
        // @ts-expect-error a sync form takes no promise
        filterEntriesKeys(pairs, async () => {
          return true
        })
        // @ts-expect-error it takes no options
        filterEntriesKeys(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
