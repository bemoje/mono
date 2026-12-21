import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findKeyInMapAsync } from './findKeyInMapAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(findKeyInMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const ages = new Map([
          ['ann', 31],
          ['bo', 7],
          ['cy', 40],
        ])
        assert.strictEqual(
          await findKeyInMapAsync(ages, async (age) => {
            return age > 18
          }),
          'ann',
          'the first'
        )
        assert.strictEqual(
          await findKeyInMapAsync(ages, async (age) => {
            return age > 99
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the first key whose value the predicate holds for', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 2],
    ])
    expect(
      await findKeyInMapAsync(input, (value) => {
        return value === 2
      })
    ).toBe('b')
    expect(
      await findKeyInMapAsync(input, async (value) => {
        return value === 2
      })
    ).toBe('b')
  })

  it('should give a key that is falsy', async () => {
    expect(
      await findKeyInMapAsync(
        new Map([
          [1, 'a'],
          [0, 'b'],
        ]),
        async (value) => {
          return value === 'b'
        }
      )
    ).toBe(0)
  })

  it('should give undefined when it holds for none, and on an empty map', async () => {
    expect(
      await findKeyInMapAsync(new Map([['a', 1]]), () => {
        return false
      })
    ).toBeUndefined()
    expect(
      await findKeyInMapAsync(new Map(), () => {
        return true
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, key, map) and start no further once it is found', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = await findKeyInMapAsync(
      input,
      async (...args) => {
        calls.push(args)
        return args[0] === 2
      },
      { concurrency: 1 }
    )
    expect(result).toBe('b')
    expect(calls).toEqual([
      [1, 'a', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(findKeyInMapAsync(new Map([['a', 1]]), Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findKeyInMapAsync(map, keep)).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(
          findKeyInMapAsync(map, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findKeyInMapAsync(readonlyMap, keep)).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findKeyInMapAsync(ages, keep)).toEqualTypeOf<Promise<string | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findKeyInMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findKeyInMapAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findKeyInMapAsync(map, keep, {})).toEqualTypeOf<Promise<string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        findKeyInMapAsync([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        findKeyInMapAsync(map, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findKeyInMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        findKeyInMapAsync(map, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findKeyInMapAsync(map, keep, { limit: 2 })
      })
    })
  })
})
