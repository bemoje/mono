import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInEntries } from '../forEachInEntries'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly [string, number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[string, number]>
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachInEntries.name, () => {
  it('examples', () => {
    expect(() => {
      const seen: string[] = []
      forEachInEntries(
        new Map([
          ['ann', 31],
          ['bo', 7],
        ]),
        (age, name) => {
          seen.push(`${name}:${age}`)
        }
      )
      assert.deepStrictEqual(seen, ['ann:31', 'bo:7'], 'value, then key')
    }).not.toThrow()
  })
  it('should hand the callback (value, key, entries), in order', () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const calls: unknown[][] = []
    forEachInEntries(input, (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(
      calls.every((call) => {
        return call[2] === input
      })
    ).toBe(true)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachInEntries(pairs, visit)).toEqualTypeOf<void>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInEntries(readonlyPairs, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInEntries(map, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInEntries(Object.entries(record), (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInEntries(generator, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInEntries(pairs, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<Iterable<readonly [string, number]>>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        forEachInEntries([1, 2], visit)
        // @ts-expect-error the callback takes the values
        forEachInEntries(pairs, visitText)
        // @ts-expect-error it takes no options
        forEachInEntries(pairs, visit, { concurrency: 2 })
      })
    })
  })
})
