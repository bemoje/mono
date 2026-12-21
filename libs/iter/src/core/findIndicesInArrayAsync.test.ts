import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findIndicesInArrayAsync } from './findIndicesInArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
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

describe(findIndicesInArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await findIndicesInArrayAsync([1, 5, 2, 8], async (value) => {
            return value > 1
          }),
          [1, 2, 3],
          'every index'
        )
        assert.deepStrictEqual(
          await findIndicesInArrayAsync([1, 5], async (value) => {
            return value > 5
          }),
          [],
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should give every index the predicate holds for, ascending, whatever the order they finish in', async () => {
    const gates = [deferred<boolean>(), deferred<boolean>(), deferred<boolean>(), deferred<boolean>()]
    const result = findIndicesInArrayAsync(gates, (gate) => {
      return gate.promise
    })
    gates[3]?.resolve(true)
    gates[1]?.resolve(true)
    gates[2]?.resolve(false)
    gates[0]?.resolve(true)
    expect(await result).toEqual([0, 1, 3])
  })

  it('should give [] when it holds for none, and on an empty array', async () => {
    expect(
      await findIndicesInArrayAsync([1, 2], () => {
        return false
      })
    ).toEqual([])
    expect(
      await findIndicesInArrayAsync([], () => {
        return true
      })
    ).toEqual([])
  })

  it('should run every predicate, with no early stop', async () => {
    const started: number[] = []
    const result = await findIndicesInArrayAsync(
      [5, 6, 7],
      (value, index) => {
        started.push(index)
        return true
      },
      { concurrency: 1 }
    )
    expect(result).toEqual([0, 1, 2])
    expect(started).toEqual([0, 1, 2])
  })

  it('should hand the callback (value, index, array)', async () => {
    const input = [10, 20]
    const calls: unknown[][] = []
    await findIndicesInArrayAsync(input, (...args) => {
      calls.push(args)
      return false
    })
    expect(calls).toEqual([
      [10, 0, input],
      [20, 1, input],
    ])
    expect(calls[0]?.[2]).toBe(input)
  })

  it('should skip a hole', async () => {
    const sparse: (number | undefined)[] = []
    sparse[1] = 1
    sparse[3] = undefined
    const isUndefined = (value: number | undefined) => {
      return value === undefined
    }
    expect(await findIndicesInArrayAsync(sparse, isUndefined)).toEqual([3])
  })

  it('should run at most concurrency predicates at once', async () => {
    const gates = Array.from({ length: 4 }, () => {
      return deferred<boolean>()
    })
    const started: number[] = []
    const result = findIndicesInArrayAsync(
      gates,
      (gate, index) => {
        started.push(index)
        return gate.promise
      },
      { concurrency: 2 }
    )
    await settle()
    expect(started).toEqual([0, 1])
    gates[0]?.resolve(true)
    await settle()
    expect(started).toEqual([0, 1, 2])
    for (const gate of gates) {
      gate.resolve(true)
    }
    expect(await result).toEqual([0, 1, 2, 3])
  })

  it('should reject when a predicate rejects, and on a concurrency that is not a whole number above 0', async () => {
    await expect(
      findIndicesInArrayAsync([1], () => {
        return Promise.reject(new Error('boom'))
      })
    ).rejects.toThrow('boom')
    await expect(findIndicesInArrayAsync([1], Boolean, { concurrency: 0 })).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesInArrayAsync(mixed, keep)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(
          findIndicesInArrayAsync(readonlyArray, async (value) => {
            return value > 0
          })
        ).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findIndicesInArrayAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findIndicesInArrayAsync(mixed, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(findIndicesInArrayAsync(mixed, keep, {})).toEqualTypeOf<Promise<number[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        findIndicesInArrayAsync(new Set([1]), keep)
        // @ts-expect-error the predicate gives a boolean
        findIndicesInArrayAsync(mixed, giveTextLater)
        // @ts-expect-error a predicate gets no stop context
        findIndicesInArrayAsync(mixed, withStop)
        // @ts-expect-error concurrency is a number
        findIndicesInArrayAsync(mixed, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        findIndicesInArrayAsync(mixed, keep, { limit: 2 })
      })
    })
  })
})
