import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { everyInEntries } from '../everyInEntries'
import { expectTypeOf } from 'vitest'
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

describe(everyInEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        everyInEntries(
          [
            ['a', 1],
            ['b', 2],
          ],
          (value) => {
            return value > 0
          }
        ),
        true,
        'all above 0'
      )
      assert.strictEqual(
        everyInEntries(
          [
            ['a', 1],
            ['b', 2],
          ],
          (value) => {
            return value > 1
          }
        ),
        false,
        'not all above 1'
      )
    }).not.toThrow()
  })

  it('should hand the callback (value, key, entries)', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    const calls: unknown[][] = []
    const result = everyInEntries(input, (...args) => {
      calls.push(args)
      return true
    })
    expect(result).toBe(true)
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
          everyInEntries(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(everyInEntries(readonlyPairs, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyInEntries(map, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyInEntries(Object.entries(record), keep)).toEqualTypeOf<boolean>()
        expectTypeOf(everyInEntries(generator, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        everyInEntries(pairs, (value, key, entries) => {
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
        everyInEntries([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        everyInEntries(pairs, giveText)
        // @ts-expect-error a sync form takes no promise
        everyInEntries(pairs, givePromise)
        // @ts-expect-error it takes no options
        everyInEntries(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
