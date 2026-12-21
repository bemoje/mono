import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastIndexAsync } from '../findLastIndexAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

// Lets every promise that can run, run: no timer, so no clock to wait on
const settle = async () => {
  for (let turn = 0; turn < 20; turn++) {
    await Promise.resolve()
  }
}

declare const mixed: (number | string)[]
declare const readonlyArray: readonly number[]
declare const keep: () => boolean
declare const giveTextLater: () => Promise<string>
declare const withStop: (a: unknown, b: unknown, c: unknown, ctx: { stop: () => void }) => never

describe(findLastIndexAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastIndexAsync([1, 5, 8, 2], async (value) => {
            return value > 4
          }),
          2,
          'the greatest index'
        )
        assert.strictEqual(
          await findLastIndexAsync([1, 5, 8], async (value) => {
            return value > 8
          }),
          -1,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the greatest index the predicate holds for', async () => {
    expect(
      await findLastIndexAsync([1, 5, 8, 2], (value) => {
        return value > 4
      })
    ).toBe(2)
    const gates = [deferred<boolean>(), deferred<boolean>(), deferred<boolean>()]
    const result = findLastIndexAsync(gates, (gate) => {
      return gate.promise
    })
    gates[0]?.resolve(true)
    await settle()
    gates[1]?.resolve(true)
    await settle()
    gates[2]?.resolve(false)
    expect(await result).toBe(1)
  })

  it('should give -1 when it holds for none, and on an empty input', async () => {
    expect(
      await findLastIndexAsync([1, 2], () => {
        return false
      })
    ).toBe(-1)
    let called = false
    const result = await findLastIndexAsync([], () => {
      called = true
      return true
    })
    expect(result).toBe(-1)
    expect(called).toBe(false)
  })

  it('should skip a hole, which the native findLastIndex visits', async () => {
    const sparse: number[] = []
    sparse[0] = 1
    sparse.length = 3
    const isHole = (value: number | undefined) => {
      return value === undefined
    }
    expect(sparse.findLastIndex(isHole)).toBe(2)
    expect(await findLastIndexAsync(sparse, isHole)).toBe(-1)
  })

  it('should hand the callback (value, index, array), the index that of the input', async () => {
    const array = [10, 20, 30]
    const calls: unknown[][] = []
    await findLastIndexAsync(array, (...args) => {
      calls.push(args)
      return false
    })
    expect(calls).toEqual([
      [30, 2, array],
      [20, 1, array],
      [10, 0, array],
    ])
    expect(calls[0]?.[2]).toBe(array)
  })

  it('should await a predicate that gives a promise', async () => {
    expect(
      await findLastIndexAsync([1, 2], async () => {
        return false
      })
    ).toBe(-1)
    expect(
      await findLastIndexAsync([1, 2], async (value) => {
        return value === 1
      })
    ).toBe(0)
  })

  it('should start the callbacks from the last index down, and none once the answer is known', async () => {
    const started: number[] = []
    const predicate = (value: number, index: number) => {
      started.push(index)
      return value <= 2
    }
    expect(await findLastIndexAsync([1, 2, 3, 4], predicate, { concurrency: 1 })).toBe(1)
    expect(started).toEqual([3, 2, 1])

    const gates = Array.from({ length: 4 }, () => {
      return deferred<boolean>()
    })
    const startedAtOnce: number[] = []
    const result = findLastIndexAsync(
      gates,
      (gate, index) => {
        startedAtOnce.push(index)
        return gate.promise
      },
      { concurrency: 2 }
    )
    gates[2]?.resolve(true)
    await settle()
    gates[3]?.resolve(false)
    expect(await result).toBe(2)
    expect(startedAtOnce).toEqual([3, 2])
  })

  it('should start all callbacks at once with no concurrency, and run at most concurrency at once', async () => {
    const gates = Array.from({ length: 4 }, () => {
      return deferred<boolean>()
    })
    const started: number[] = []
    const all = findLastIndexAsync(gates, (gate, index) => {
      started.push(index)
      return gate.promise
    })
    expect(started).toEqual([3, 2, 1, 0])
    for (const gate of gates) {
      gate.resolve(false)
    }
    expect(await all).toBe(-1)

    const capped = Array.from({ length: 3 }, () => {
      return deferred<boolean>()
    })
    const startedCapped: number[] = []
    const result = findLastIndexAsync(
      capped,
      (gate, index) => {
        startedCapped.push(index)
        return gate.promise
      },
      { concurrency: 2 }
    )
    await settle()
    expect(startedCapped).toEqual([2, 1])
    capped[2]?.resolve(false)
    await settle()
    expect(startedCapped).toEqual([2, 1, 0])
    for (const gate of capped) {
      gate.resolve(false)
    }
    expect(await result).toBe(-1)
  })

  it('should reject when a callback rejects, and on a concurrency that is not a whole number above 0', async () => {
    await expect(
      findLastIndexAsync([1, 2, 3], () => {
        return Promise.reject(new Error('boom'))
      })
    ).rejects.toThrow('boom')
    for (const concurrency of [0, -1, 1.5, Number.NaN]) {
      await expect(findLastIndexAsync([1], Boolean, { concurrency })).rejects.toThrow(RangeError)
    }
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findLastIndexAsync(mixed, keep)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          findLastIndexAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findLastIndexAsync(readonlyArray, keep)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findLastIndexAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastIndexAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastIndexAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findLastIndexAsync(mixed, keep, {})).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findLastIndexAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findLastIndexAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findLastIndexAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findLastIndexAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findLastIndexAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
