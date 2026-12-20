import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { someInEntries } from '../someInEntries'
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

describe(someInEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        someInEntries(
          [
            ['a', 1],
            ['b', 2],
          ],
          (value) => {
            return value > 1
          }
        ),
        true,
        'one above 1'
      )
      assert.strictEqual(
        someInEntries(
          [
            ['a', 1],
            ['b', 2],
          ],
          (value) => {
            return value > 2
          }
        ),
        false,
        'none above 2'
      )
    }).not.toThrow()
  })

  it('should hand the callback (value, key, entries)', () => {
    const input: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    const calls: unknown[][] = []
    const result = someInEntries(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(result).toBe(false)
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
          someInEntries(pairs, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<boolean>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(someInEntries(readonlyPairs, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someInEntries(map, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someInEntries(Object.entries(record), keep)).toEqualTypeOf<boolean>()
        expectTypeOf(someInEntries(generator, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        someInEntries(pairs, (value, key, entries) => {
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
        someInEntries([1, 2], keep)
        // @ts-expect-error the predicate gives a boolean
        someInEntries(pairs, giveText)
        // @ts-expect-error a sync form takes no promise
        someInEntries(pairs, givePromise)
        // @ts-expect-error it takes no options
        someInEntries(pairs, keep, { concurrency: 2 })
      })
    })
  })
})
