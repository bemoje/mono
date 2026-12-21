import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastKeyInMapAsync } from './findLastKeyInMapAsync'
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

describe(findLastKeyInMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const ages = new Map([
          ['cy', 31],
          ['bo', 7],
          ['cy', 40],
        ])
        assert.strictEqual(
          await findLastKeyInMapAsync(ages, async (age) => {
            return age > 18
          }),
          'cy',
          'the last'
        )
        assert.strictEqual(
          await findLastKeyInMapAsync(ages, async (age) => {
            return age > 99
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the last key whose value the predicate holds for', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 2],
    ])
    expect(
      await findLastKeyInMapAsync(input, (value) => {
        return value === 2
      })
    ).toBe('c')
    expect(
      await findLastKeyInMapAsync(input, async (value) => {
        return value === 2
      })
    ).toBe('c')
  })

  it('should give a key that is falsy', async () => {
    expect(
      await findLastKeyInMapAsync(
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
      await findLastKeyInMapAsync(new Map([['a', 1]]), () => {
        return false
      })
    ).toBeUndefined()
    expect(
      await findLastKeyInMapAsync(new Map(), () => {
        return true
      })
    ).toBeUndefined()
  })

  it('should hand the callback (value, key, map) and start from the last entry down, and none further once it is found', async () => {
    const input = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    const calls: unknown[][] = []
    const result = await findLastKeyInMapAsync(
      input,
      async (...args) => {
        calls.push(args)
        return args[0] === 2
      },
      { concurrency: 1 }
    )
    expect(result).toBe('b')
    expect(calls).toEqual([
      [3, 'c', input],
      [2, 'b', input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should hand the options on', async () => {
    await expect(findLastKeyInMapAsync(new Map([['a', 1]]), Boolean, { concurrency: 0 })).rejects.toThrow(
      RangeError
    )
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyInMapAsync(map, keep)).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(
          findLastKeyInMapAsync(map, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findLastKeyInMapAsync(readonlyMap, keep)).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findLastKeyInMapAsync(ages, keep)).toEqualTypeOf<Promise<string | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastKeyInMapAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyInMapAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<string | undefined>
        >()
        expectTypeOf(findLastKeyInMapAsync(map, keep, {})).toEqualTypeOf<Promise<string | undefined>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        findLastKeyInMapAsync([['a', 1]], keep)
        // @ts-expect-error the predicate gives a boolean
        findLastKeyInMapAsync(map, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastKeyInMapAsync(map, withStop)
        // @ts-expect-error concurrency is a number
        findLastKeyInMapAsync(map, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastKeyInMapAsync(map, keep, { limit: 2 })
      })
    })
  })
})
