import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { sortSetByAsync } from '../sortSetByAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const toNumber: () => number
declare const toBoolean: () => Promise<boolean>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => number

describe(sortSetByAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          [
            ...(await sortSetByAsync(new Set(['ccc', 'a', 'bb']), async (word) => {
              return word.length
            })),
          ],
          ['a', 'bb', 'ccc'],
          'by an awaited rank'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give a Set ordered by what the selector gives, awaited', async () => {
    const input = new Set([3, 1, 2])
    const result = await sortSetByAsync(input, async (value) => {
      return -value
    })
    expect(result).toBeInstanceOf(Set)
    expect([...result]).toEqual([3, 2, 1])
    expect([...input]).toEqual([3, 1, 2])
  })
  it('should hand the callback (value, value, set)', async () => {
    const set = new Set(['a'])
    const calls: unknown[][] = []
    await sortSetByAsync(set, (...args) => {
      calls.push(args)
      return 0
    })
    expect(calls).toEqual([['a', 'a', set]])
    expect(calls[0][2]).toBe(set)
  })
  it('should hand the options on', async () => {
    await expect(
      sortSetByAsync(
        new Set([1]),
        (value) => {
          return value
        },
        { concurrency: 0 }
      )
    ).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          sortSetByAsync(set, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(
          sortSetByAsync(set, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(
          sortSetByAsync(set, async (value) => {
            return BigInt(value)
          })
        ).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(
          sortSetByAsync(set, async (value) => {
            return new Date(value)
          })
        ).toEqualTypeOf<Promise<Set<number>>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(sortSetByAsync(readonlySet, toNumber)).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(sortSetByAsync(ids, toNumber)).toEqualTypeOf<Promise<Set<number>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        sortSetByAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
          return value
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(sortSetByAsync(set, toNumber, { concurrency: 2 })).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(sortSetByAsync(set, toNumber, {})).toEqualTypeOf<Promise<Set<number>>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        sortSetByAsync([1], toNumber)
        // @ts-expect-error a boolean is no rank
        sortSetByAsync(set, toBoolean)
        // @ts-expect-error a selector gets no stop context
        sortSetByAsync(set, withStop)
        // @ts-expect-error concurrency is a number
        sortSetByAsync(set, toNumber, { concurrency: '2' })
      })
    })
  })
})
