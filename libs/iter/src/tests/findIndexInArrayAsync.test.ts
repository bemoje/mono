import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndexInArrayAsync } from '../findIndexInArrayAsync'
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

describe(findIndexInArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findIndexInArrayAsync([1, 5, 8], async (value) => {
            return value > 4
          }),
          1,
          'the least index'
        )
        assert.strictEqual(
          await findIndexInArrayAsync([1, 5, 8], async (value) => {
            return value > 8
          }),
          -1,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the least index the predicate holds for', async () => {
    expect(
      await findIndexInArrayAsync([1, 5, 8, 12], (value) => {
        return value > 4
      })
    ).toBe(1)
    const gates = [deferred<boolean>(), deferred<boolean>(), deferred<boolean>()]
    const result = findIndexInArrayAsync(gates, (gate) => {
      return gate.promise
    })
    gates[2]?.resolve(true)
    await settle()
    gates[1]?.resolve(true)
    await settle()
    gates[0]?.resolve(false)
    expect(await result).toBe(1)
  })

  it('should give -1 when it holds for none, and on an empty input', async () => {
    expect(
      await findIndexInArrayAsync([1, 2], () => {
        return false
      })
    ).toBe(-1)
    let called = false
    const result = await findIndexInArrayAsync([], () => {
      called = true
      return true
    })
    expect(result).toBe(-1)
    expect(called).toBe(false)
  })

  it('should hand the callback (value, index, array)', async () => {
    const array = [10, 20]
    const calls: unknown[][] = []
    await findIndexInArrayAsync(array, (...args) => {
      calls.push(args)
      return false
    })
    expect(calls).toEqual([
      [10, 0, array],
      [20, 1, array],
    ])
    expect(calls[0]?.[2]).toBe(array)
  })

  it('should await a predicate that gives a promise', async () => {
    expect(
      await findIndexInArrayAsync([1, 2], async () => {
        return false
      })
    ).toBe(-1)
    expect(
      await findIndexInArrayAsync([1, 2], async (value) => {
        return value === 2
      })
    ).toBe(1)
  })

  it('should start the callbacks in index order', async () => {
    const started: number[] = []
    const predicate = (value: number, index: number) => {
      started.push(index)
      return false
    }
    await findIndexInArrayAsync([5, 6, 7, 8], predicate, { concurrency: 2 })
    expect(started).toEqual([0, 1, 2, 3])
  })

  it('should start all callbacks at once with no concurrency', async () => {
    const gates = [deferred<boolean>(), deferred<boolean>(), deferred<boolean>()]
    const started: number[] = []
    const result = findIndexInArrayAsync(gates, (gate, index) => {
      started.push(index)
      return gate.promise
    })
    expect(started).toEqual([0, 1, 2])
    for (const gate of gates) {
      gate.resolve(false)
    }
    expect(await result).toBe(-1)
  })

  it('should run at most concurrency callbacks at once', async () => {
    const gates = Array.from({ length: 5 }, () => {
      return deferred<boolean>()
    })
    const started: number[] = []
    let running = 0
    let mostRunning = 0
    const result = findIndexInArrayAsync(
      gates,
      async (gate, index) => {
        started.push(index)
        running++
        mostRunning = Math.max(mostRunning, running)
        try {
          return await gate.promise
        } finally {
          running--
        }
      },
      { concurrency: 2 }
    )
    await settle()
    expect(started).toEqual([0, 1])
    gates[0]?.resolve(false)
    await settle()
    expect(started).toEqual([0, 1, 2])
    for (const gate of gates) {
      gate.resolve(false)
    }
    expect(await result).toBe(-1)
    expect(started).toEqual([0, 1, 2, 3, 4])
    expect(mostRunning).toBe(2)
  })

  it('should start no callback once the answer is known', async () => {
    const started: number[] = []
    const predicate = (value: number, index: number) => {
      started.push(index)
      return value === 6
    }
    expect(await findIndexInArrayAsync([5, 6, 7, 8], predicate, { concurrency: 1 })).toBe(1)
    expect(started).toEqual([0, 1])

    const gates = Array.from({ length: 4 }, () => {
      return deferred<boolean>()
    })
    const startedAtOnce: number[] = []
    const result = findIndexInArrayAsync(
      gates,
      (gate, index) => {
        startedAtOnce.push(index)
        return gate.promise
      },
      { concurrency: 2 }
    )
    gates[1]?.resolve(true)
    await settle()
    gates[0]?.resolve(false)
    expect(await result).toBe(1)
    expect(startedAtOnce).toEqual([0, 1])
  })

  it('should reject when a callback rejects or throws', async () => {
    const started: number[] = []
    const rejecting = (value: number, index: number) => {
      started.push(index)
      return Promise.reject(new Error('boom'))
    }
    await expect(findIndexInArrayAsync([1, 2, 3], rejecting, { concurrency: 1 })).rejects.toThrow('boom')
    expect(started).toEqual([0])

    await expect(
      findIndexInArrayAsync([1], () => {
        throw new Error('thrown')
      })
    ).rejects.toThrow('thrown')

    const gates = [deferred<boolean>(), deferred<boolean>()]
    const result = findIndexInArrayAsync(gates, (gate) => {
      return gate.promise
    })
    gates[1]?.reject(new Error('second'))
    gates[0]?.reject(new Error('first'))
    await expect(result).rejects.toThrow('second')
  })

  it('should reject with a RangeError on a concurrency that is not a whole number above 0', async () => {
    let called = false
    const predicate = () => {
      called = true
      return true
    }
    for (const concurrency of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(findIndexInArrayAsync([1], predicate, { concurrency })).rejects.toThrow(RangeError)
    }
    expect(called).toBe(false)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          findIndexInArrayAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number>>()
        expectTypeOf(
          findIndexInArrayAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(findIndexInArrayAsync(readonlyArray, keep)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findIndexInArrayAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndexInArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        findIndexInArrayAsync([1, 2, 3] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2 | 3>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findIndexInArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number>>()
        expectTypeOf(findIndexInArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findIndexInArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findIndexInArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findIndexInArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findIndexInArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findIndexInArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
