import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastInEntries } from '../findLastInEntries'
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

describe(findLastInEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastInEntries(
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
        findLastInEntries(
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
    const result = findLastInEntries(entries, (value, key) => {
      seen.push(key)
      return key === 'b'
    })
    expect(result).toBeUndefined()
    expect(seen).toEqual(['c', 'b'])
    expect(
      findLastInEntries([['c', 0]], () => {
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
    const result = findLastInEntries(input, (...args) => {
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
    const result = findLastInEntries([], () => {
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
    findLastInEntries(entries, () => {
      return false
    })
    findLastInEntries(map, () => {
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
          findLastInEntries(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          findLastInEntries(pairs, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<number | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findLastInEntries(readonlyPairs, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastInEntries(map, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastInEntries(Object.entries(record), keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLastInEntries(generator, keep)).toEqualTypeOf<number | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastInEntries(pairs, (value, key, entries) => {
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
        findLastInEntries([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastInEntries(pairs, giveText)
        // @ts-expect-error a sync form takes no promise
        findLastInEntries(pairs, givePromise)
        // @ts-expect-error it takes no options
        findLastInEntries(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
