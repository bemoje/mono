import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastEntries } from '../findLastEntries'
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

describe(findLastEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastEntries(
          [
            ['a', 1],
            ['b', 2],
          ],
          (value) => {
            return value > 0
          }
        ),
        2,
        'the last'
      )
      assert.strictEqual(
        findLastEntries(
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

  it('should give the value of the last pair found, also when it is undefined', () => {
    const entries: [string, number | undefined][] = [
      ['a', 1],
      ['b', undefined],
      ['c', 3],
    ]
    const seen: string[] = []
    const result = findLastEntries(entries, (value, key) => {
      seen.push(key)
      return key === 'b'
    })
    expect(result).toBeUndefined()
    expect(seen).toEqual(['c', 'b'])
    expect(
      findLastEntries([['c', 0]], () => {
        return true
      })
    ).toBe(0)
  })

  it('should hand the callback (value, key, entries), from the last pair', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    const calls: unknown[][] = []
    const result = findLastEntries(input, (...args) => {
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

  it('should handle an empty input', () => {
    let called = false
    const result = findLastEntries([], () => {
      called = true
      return true
    })
    expect(result).toBeUndefined()
    expect(called).toBe(false)
  })

  it('should leave the input unchanged', () => {
    const entries: [string, number][] = [
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]
    const map = new Map(entries)
    findLastEntries(entries, () => {
      return false
    })
    findLastEntries(map, () => {
      return false
    })
    expect(entries).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    expect([...map]).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastEntries(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastEntries(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastEntries(readonlyPairs, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastEntries(map, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastEntries(Object.entries(record), keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastEntries(generator, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastEntries(pairs, (value, key, entries) => {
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
        findLastEntries([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastEntries(pairs, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastEntries(pairs, givePromise)
        // @ts-expect-error it takes no options
        findLastEntries(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
