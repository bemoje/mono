import assert from 'node:assert'
import { expect } from 'vitest'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterArrayAsync } from '../../src/core/filterArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const readonlyArray: readonly number[]
declare const keep: () => boolean

describe(filterArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterArrayAsync([1, 2, 3, 4], async (value) => {
            return value % 2 === 0
          }),
          [2, 4],
          'even'
        )
        const first = await filterArrayAsync(
          [1, 5, 9],
          async (value, _index, _array, ctx) => {
            if (value > 4) {
              ctx.stop()
            }
            return value > 4
          },
          { concurrency: 1 }
        )
        assert.deepStrictEqual(first, [5], 'stopped')
      })()
    ).resolves.toBeUndefined()
  })
  it('should keep the values the predicate holds for, in order', async () => {
    const gates = [Promise.withResolvers<void>(), Promise.withResolvers<void>(), Promise.withResolvers<void>()]
    const result = filterArrayAsync([1, 2, 3], async (value, index) => {
      await gates[index].promise
      return value !== 2
    })
    gates[2].resolve()
    gates[1].resolve()
    gates[0].resolve()
    expect(await result).toEqual([1, 3])
  })
  it('should hand the callback (value, index, array, ctx)', async () => {
    const input = ['a']
    const seen: unknown[][] = []
    await filterArrayAsync(input, (...args) => {
      seen.push(args)
      return true
    })
    expect(seen).toHaveLength(1)
    expect(seen[0].slice(0, 2)).toEqual(['a', 0])
    expect(seen[0][2]).toBe(input)
    expect(seen[0][3]).toEqual({ stop: expect.any(Function) })
  })
  it('should give a new array and leave the input unchanged', async () => {
    const input = Object.freeze([1, 2, 3])
    const result = await filterArrayAsync(input, () => {
      return true
    })
    expect(result).toEqual([1, 2, 3])
    expect(result).not.toBe(input)
    expect(input).toEqual([1, 2, 3])
  })
  it('should leave a hole out, calling no predicate for it', async () => {
    const sparse: number[] = []
    sparse[0] = 1
    sparse[2] = 3
    const predicate = vi.fn(() => {
      return true
    })
    expect(await filterArrayAsync(sparse, predicate)).toEqual([1, 3])
    expect(predicate).toHaveBeenCalledTimes(2)
  })
  it('should handle an empty input', async () => {
    const predicate = vi.fn(() => {
      return true
    })
    expect(await filterArrayAsync([], predicate)).toEqual([])
    expect(predicate).not.toHaveBeenCalled()
  })
  it('should run at most concurrency callbacks at once', async () => {
    let running = 0
    let peak = 0
    const predicate = async () => {
      running++
      peak = Math.max(peak, running)
      await Promise.resolve()
      running--
      return true
    }
    await filterArrayAsync([1, 2, 3, 4, 5], predicate, { concurrency: 2 })
    expect(peak).toBe(2)
    peak = 0
    await filterArrayAsync([1, 2, 3, 4, 5], predicate)
    expect(peak).toBe(5)
  })
  it('should start no callback after stop', async () => {
    const called: number[] = []
    const result = await filterArrayAsync(
      [1, 2, 3, 4],
      async (value, _index, _array, ctx) => {
        called.push(value)
        if (value === 2) {
          ctx.stop()
        }
        return true
      },
      { concurrency: 1 }
    )
    expect(called).toEqual([1, 2])
    expect(result).toEqual([1, 2])
  })
  it('should start no callback after a stop before the first await, with no concurrency', async () => {
    const called: number[] = []
    const result = await filterArrayAsync([1, 2, 3, 4], async (value, _index, _array, ctx) => {
      called.push(value)
      if (value === 2) {
        ctx.stop()
      }
      return true
    })
    expect(called).toEqual([1, 2])
    expect(result).toEqual([1, 2])
  })
  it('should reject when a callback rejects or throws, leaving no rejection unhandled', async () => {
    await expect(
      filterArrayAsync([1, 2, 3], async (value) => {
        throw new Error(`async ${value}`)
      })
    ).rejects.toThrow('async 1')
    await expect(
      filterArrayAsync([1], () => {
        throw new Error('sync')
      })
    ).rejects.toThrow('sync')
    const called: number[] = []
    await expect(
      filterArrayAsync(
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
    const result = filterArrayAsync(
      [1],
      () => {
        return true
      },
      { concurrency: 0 }
    )
    await expect(result).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
        expectTypeOf(
          filterArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(readonlyArray, () => {
            return true
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          filterArrayAsync([1, 2, 3] as const, (value) => {
            return value > 1
          })
        ).toEqualTypeOf<Promise<(1 | 2 | 3)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(mixed, async (value, index, array, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
            return true
          })
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(
          filterArrayAsync(
            mixed,
            () => {
              return true
            },
            { concurrency: 2 }
          )
        ).toEqualTypeOf<Promise<(number | string)[]>>()
        expectTypeOf(
          filterArrayAsync(
            mixed,
            () => {
              return true
            },
            {}
          )
        ).toEqualTypeOf<Promise<(number | string)[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        filterArrayAsync(new Set([1]), () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterArrayAsync(mixed, async () => {
          return 'yes'
        })
        // @ts-expect-error concurrency is a number
        filterArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        filterArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
