import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInSetAsync } from '../forEachInSetAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const set: Set<number>
declare const readonlySet: ReadonlySet<number>
class Ids extends Set<number> {}
declare const ids: Ids
declare const visit: () => void
declare const visitText: (value: string) => void

describe(forEachInSetAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const seen: string[] = []
        await forEachInSetAsync(new Set(['a', 'b']), async (letter, key) => {
          seen.push(`${key}${letter}`)
        })
        assert.deepStrictEqual(seen, ['aa', 'bb'], 'the key is the value')
      })()
    ).resolves.toBeUndefined()
  })
  it('should hand the callback (value, value, set, ctx)', async () => {
    const input = new Set(['a', 'b'])
    const calls: unknown[][] = []
    await forEachInSetAsync(input, (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      ['a', 'a', input, { stop: expect.any(Function) }],
      ['b', 'b', input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[2] === input
      })
    ).toBe(true)
  })

  it('should hand the options on', async () => {
    await expect(forEachInSetAsync(new Set([1]), String, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachInSetAsync(set, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInSetAsync(set, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachInSetAsync(set, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInSetAsync(set, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInSetAsync(readonlySet, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInSetAsync(ids, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInSetAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number>>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachInSetAsync(set, (value, key, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachInSetAsync(set, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachInSetAsync(set, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no Set
        forEachInSetAsync([1], visit)
        // @ts-expect-error the callback takes the values
        forEachInSetAsync(set, visitText)
        // @ts-expect-error concurrency is a number
        forEachInSetAsync(set, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachInSetAsync(set, visit, { limit: 2 })
      })
    })
  })
})
