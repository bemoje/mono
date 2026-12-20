import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findInEntries } from '../findInEntries'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number | string][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const keep: () => boolean
declare const giveText: () => string
declare const givePromise: () => Promise<boolean>

describe(findInEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findInEntries(
          [
            ['a', 1],
            ['b', 2],
          ],
          (value) => {
            return value > 0
          }
        ),
        1,
        'the first'
      )
      assert.strictEqual(
        findInEntries(
          [
            ['a', 1],
            ['b', 2],
          ],
          (value) => {
            return value > 2
          }
        ),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should give the value of the first pair found, also when it is undefined', () => {
    const entries: [string, number | undefined][] = [
      ['a', 1],
      ['b', undefined],
      ['c', 3],
    ]
    const seen: string[] = []
    const result = findInEntries(entries, (value, key) => {
      seen.push(key)
      return key === 'b'
    })
    expect(result).toBeUndefined()
    expect(seen).toEqual(['a', 'b'])
    expect(
      findInEntries([['a', 0]], () => {
        return true
      })
    ).toBe(0)
  })

  it('should hand the callback (value, key, entries)', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    const calls: unknown[][] = []
    const result = findInEntries(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBeUndefined()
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
          findInEntries(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findInEntries(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findInEntries(readonlyPairs, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findInEntries(map, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findInEntries(Object.entries(record), keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findInEntries(generator, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findInEntries(pairs, (value, key, entries) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(entries).toEqualTypeOf<Iterable<readonly [string, number | string]>>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        findInEntries([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        findInEntries(pairs, giveText)
        // @ts-expect-error a sync form takes no promise
        findInEntries(pairs, givePromise)
        // @ts-expect-error it takes no options
        findInEntries(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
