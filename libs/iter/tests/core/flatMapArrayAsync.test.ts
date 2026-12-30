import assert from 'node:assert'
import { expect } from 'vitest'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapArrayAsync } from '../../src/core/flatMapArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyArray: readonly number[]
declare const toTexts: (value: unknown) => string[]
declare const giveNumber: () => number
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(flatMapArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await flatMapArrayAsync(['ab', 'c'], async (word) => {
            return word
          }),
          ['ab', 'c'],
          'a string, one value'
        )
        assert.deepStrictEqual(
          await flatMapArrayAsync([1, 2], (value) => {
            return [value, value * 10]
          }),
          [1, 10, 2, 20],
          'an array'
        )
      })()
    ).resolves.toBeUndefined()
  })
  function deferred<T>() {
    let resolve!: (value: T) => void
    const promise = new Promise<T>((done) => {
      resolve = done
    })
    return { promise, resolve }
  }
  async function flush() {
    for (let turn = 0; turn < 50; turn++) {
      await Promise.resolve()
    }
  }
  it('should give what the mapper gives for each value, one after another, in the input order', async () => {
    const gates = [deferred<number[]>(), deferred<number[]>(), deferred<number[]>()]
    const result = flatMapArrayAsync([0, 1, 2], (_, index) => {
      return gates[index].promise
    })
    gates[2].resolve([20, 21])
    gates[0].resolve([0])
    gates[1].resolve([10, 11])
    expect(await result).toEqual([0, 10, 11, 20, 21])
  })
  it('should take any iterable from the mapper: an array, a Set, a generator, and a string as one value', async () => {
    function* generated() {
      yield 3
    }
    const mappers: (() => Iterable<number | string>)[] = [
      () => {
        return [1]
      },
      () => {
        return new Set([2])
      },
      generated,
      () => {
        return 'ab'
      },
    ]
    expect(
      await flatMapArrayAsync(mappers, (mapper) => {
        return mapper()
      })
    ).toEqual([1, 2, 3, 'ab'])
    expect(
      await flatMapArrayAsync(mappers, async (mapper) => {
        return mapper()
      })
    ).toEqual([1, 2, 3, 'ab'])
  })
  it('should flatten one level only', async () => {
    expect(
      await flatMapArrayAsync([1, 2], (value) => {
        return [[value], [value]]
      })
    ).toEqual([[1], [1], [2], [2]])
  })
  it('should hand the callback (value, index, array)', async () => {
    const array = ['a', 'b']
    const calls: unknown[][] = []
    await flatMapArrayAsync(array, (...args) => {
      calls.push(args)
      return []
    })
    expect(calls).toEqual([
      ['a', 0, array],
      ['b', 1, array],
    ])
    expect(calls[0][2]).toBe(array)
  })
  it('should leave the input unchanged', async () => {
    const array = [1, 2]
    const result = await flatMapArrayAsync(array, (value) => {
      return [value]
    })
    expect(result).not.toBe(array)
    expect(array).toEqual([1, 2])
  })
  it('should give nothing for a hole, calling no mapper for it', async () => {
    const sparse: number[] = []
    sparse[0] = 1
    sparse[2] = 3
    const mapper = vi.fn((value: number) => {
      return [value, value]
    })
    expect(await flatMapArrayAsync(sparse, mapper)).toEqual([1, 1, 3, 3])
    expect(mapper).toHaveBeenCalledTimes(2)
  })
  it('should skip a hole in an array the mapper gives, as the native flatMap does', async () => {
    const group: number[] = []
    group[1] = 1
    expect(
      await flatMapArrayAsync([0], () => {
        return group
      })
    ).toEqual(
      [0].flatMap(() => {
        return group
      })
    )
  })
  it('should handle an empty input', async () => {
    expect(
      await flatMapArrayAsync([], () => {
        return [1]
      })
    ).toEqual([])
  })
  it('should run at most concurrency callbacks at once', async () => {
    const gates = [0, 1, 2, 3, 4].map(() => {
      return deferred<number[]>()
    })
    const started: number[] = []
    let running = 0
    let mostAtOnce = 0
    const result = flatMapArrayAsync(
      [0, 1, 2, 3, 4],
      async (_, index) => {
        started.push(index)
        running++
        mostAtOnce = Math.max(mostAtOnce, running)
        try {
          return await gates[index].promise
        } finally {
          running--
        }
      },
      { concurrency: 2 }
    )
    await flush()
    expect(started).toEqual([0, 1])
    gates[0].resolve([0])
    await flush()
    expect(started).toEqual([0, 1, 2])
    gates[1].resolve([1])
    gates[2].resolve([2])
    await flush()
    expect(started).toEqual([0, 1, 2, 3, 4])
    gates[3].resolve([3])
    gates[4].resolve([4])
    expect(await result).toEqual([0, 1, 2, 3, 4])
    expect(mostAtOnce).toBe(2)
  })
  it('should reject when a callback rejects or throws, leaving no rejection unhandled', async () => {
    const boom = new Error('boom')
    const fail: ((value: number) => number[] | Promise<number[]>)[] = [
      () => {
        throw boom
      },
      () => {
        return Promise.reject(boom)
      },
    ]
    for (const failing of fail) {
      const called: number[] = []
      const mapper = (value: number) => {
        called.push(value)
        return value === 2 ? failing(value) : [value]
      }
      await expect(flatMapArrayAsync([1, 2, 3, 4], mapper, { concurrency: 1 })).rejects.toBe(boom)
      expect(called).toEqual([1, 2])
      await expect(flatMapArrayAsync([1, 2, 3, 4], mapper)).rejects.toBe(boom)
      await flush()
    }
  })
  it('should reject with a RangeError on a concurrency that is not a whole number above 0', async () => {
    const mapper = vi.fn((value: number) => {
      return [value]
    })
    for (const concurrency of [0, -1, 1.5, Number.NaN, Number.NEGATIVE_INFINITY]) {
      await expect(flatMapArrayAsync([1], mapper, { concurrency })).rejects.toThrow(RangeError)
    }
    expect(mapper).not.toHaveBeenCalled()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapArrayAsync(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          flatMapArrayAsync(numbers, async (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          flatMapArrayAsync(numbers, () => {
            return [[1]]
          })
        ).toEqualTypeOf<Promise<number[][]>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapArrayAsync(readonlyArray, toTexts)).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(
          flatMapArrayAsync([1, 2] as const, (value) => {
            return [value]
          })
        ).toEqualTypeOf<Promise<(1 | 2)[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapArrayAsync(numbers, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly number[]>()
          return []
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(flatMapArrayAsync(numbers, toTexts, { concurrency: 2 })).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(flatMapArrayAsync(numbers, toTexts, {})).toEqualTypeOf<Promise<string[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        flatMapArrayAsync(new Set([1]), toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapArrayAsync(numbers, giveNumber)
        // @ts-expect-error a mapper gets no stop context
        flatMapArrayAsync(numbers, withStop)
        // @ts-expect-error concurrency is a number
        flatMapArrayAsync(numbers, toTexts, { concurrency: '2' })
        // @ts-expect-error no such option
        flatMapArrayAsync(numbers, toTexts, { limit: 2 })
      })
    })
  })
})
