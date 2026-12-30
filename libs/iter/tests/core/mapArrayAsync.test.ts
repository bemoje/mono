import assert from 'node:assert'
import { expect } from 'vitest'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapArrayAsync } from '../../src/core/mapArrayAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyArray: readonly number[]
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(mapArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await mapArrayAsync([1, 2, 3], async (value) => {
            return value * 10
          }),
          [10, 20, 30],
          'times ten'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should give the mapped values in the input order', async () => {
    const gates = [Promise.withResolvers<void>(), Promise.withResolvers<void>(), Promise.withResolvers<void>()]
    const result = mapArrayAsync([1, 2, 3], async (value, index) => {
      await gates[index].promise
      return value * 10
    })
    gates[2].resolve()
    gates[1].resolve()
    gates[0].resolve()
    expect(await result).toEqual([10, 20, 30])
  })
  it('should hand the callback (value, index, array)', async () => {
    const input = ['a']
    const seen: unknown[][] = []
    await mapArrayAsync(input, (...args) => {
      seen.push(args)
      return 1
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 0])
    expect(seen[0][2]).toBe(input)
    expect(seen[0]).toHaveLength(3)
  })
  it('should leave the input unchanged', async () => {
    const input = Object.freeze([1, 2, 3])
    const result = await mapArrayAsync(input, (value) => {
      return value
    })
    expect(result).toEqual([1, 2, 3])
    expect(result).not.toBe(input)
    expect(input).toEqual([1, 2, 3])
    const one = [1]
    expect(
      await mapArrayAsync(one, (value) => {
        return value
      })
    ).not.toBe(one)
  })
  it('should keep the input length, a hole read as undefined, calling no mapper for it', async () => {
    const sparse: number[] = []
    sparse[0] = 1
    sparse[2] = 3
    sparse.length = 4
    const mapper = vi.fn((value: number) => {
      return value * 2
    })
    const mapped = await mapArrayAsync(sparse, mapper)
    expect(mapped).toHaveLength(4)
    expect([mapped[0], mapped[1], mapped[2], mapped[3]]).toEqual([2, undefined, 6, undefined])
    expect(mapper).toHaveBeenCalledTimes(2)
  })
  it('should handle an empty input', async () => {
    const mapper = vi.fn(() => {
      return 1
    })
    expect(await mapArrayAsync([], mapper)).toEqual([])
    expect(mapper).not.toHaveBeenCalled()
  })
  it('should run at most concurrency callbacks at once', async () => {
    let running = 0
    let peak = 0
    const mapper = async () => {
      running++
      peak = Math.max(peak, running)
      await Promise.resolve()
      running--
      return 1
    }
    await mapArrayAsync([1, 2, 3, 4, 5], mapper, { concurrency: 2 })
    expect(peak).toBe(2)
    peak = 0
    await mapArrayAsync([1, 2, 3, 4, 5], mapper)
    expect(peak).toBe(5)
  })
  it('should reject when a callback rejects or throws, leaving no rejection unhandled', async () => {
    await expect(
      mapArrayAsync([1, 2, 3], async (value) => {
        throw new Error(`async ${value}`)
      })
    ).rejects.toThrow('async 1')
    await expect(
      mapArrayAsync([1], () => {
        throw new Error('sync')
      })
    ).rejects.toThrow('sync')
    const called: number[] = []
    await expect(
      mapArrayAsync(
        [1, 2, 3],
        async (value) => {
          called.push(value)
          throw new Error('boom')
        },
        { concurrency: 1 }
      )
    ).rejects.toThrow('boom')
    expect(called).toEqual([1])
  })
  it('should reject with a RangeError on a concurrency that is not a whole number above 0', async () => {
    const result = mapArrayAsync(
      [1],
      () => {
        return 1
      },
      { concurrency: 0 }
    )
    await expect(result).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapArrayAsync(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          mapArrayAsync(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<Promise<string[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(mapArrayAsync(readonlyArray, String)).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          mapArrayAsync([1, 2] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<Promise<(1 | 2)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapArrayAsync(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(mapArrayAsync(numbers, String, { concurrency: 2 })).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(mapArrayAsync(numbers, String, {})).toEqualTypeOf<Promise<string[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        mapArrayAsync(new Set([1]), String)
        // @ts-expect-error a mapper gets no stop context
        mapArrayAsync(numbers, withStop)
        // @ts-expect-error concurrency is a number
        mapArrayAsync(numbers, String, { concurrency: '2' })
        // @ts-expect-error no such option
        mapArrayAsync(numbers, String, { limit: 2 })
      })
    })
  })
})
