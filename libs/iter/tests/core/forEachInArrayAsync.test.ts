import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEachInArrayAsync } from '../../src/core/forEachInArrayAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const visit: () => void
declare const visitText: (value: string) => void

const flush = () => {
  return new Promise<void>((done) => {
    setImmediate(done)
  })
}
describe(forEachInArrayAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const seen: string[] = []
        await forEachInArrayAsync(['a', 'b', 'c'], async (letter, index) => {
          seen.push(`${index}${letter}`)
        })
        assert.deepStrictEqual(seen, ['0a', '1b', '2c'], 'all, one by one if concurrency is 1')
        const first: string[] = []
        await forEachInArrayAsync(
          ['a', 'b', 'c'],
          (letter, _index, _array, ctx) => {
            first.push(letter)
            ctx.stop()
          },
          { concurrency: 1 }
        )
        assert.deepStrictEqual(first, ['a'], 'stop')
      })()
    ).resolves.toBeUndefined()
  })
  it('should run the callback for each value and resolve once all are done', async () => {
    const gates = [Promise.withResolvers<void>(), Promise.withResolvers<void>()]
    const started: number[] = []
    let isSettled = false
    const run = forEachInArrayAsync([0, 1], async (value) => {
      started.push(value)
      await gates[value]?.promise
    }).then(() => {
      isSettled = true
    })
    expect(started).toEqual([0, 1])
    gates[1]?.resolve()
    await flush()
    expect(isSettled).toBe(false)
    gates[0]?.resolve()
    await run
    expect(isSettled).toBe(true)
    await expect(
      forEachInArrayAsync([1], () => {
        return 'ignored'
      })
    ).resolves.toBeUndefined()
  })
  it('should hand the callback (value, index, array, ctx)', async () => {
    const input = ['a', 'b']
    const calls: unknown[][] = []
    await forEachInArrayAsync(input, (...args) => {
      calls.push(args)
    })
    expect(calls).toEqual([
      ['a', 0, input, { stop: expect.any(Function) }],
      ['b', 1, input, { stop: expect.any(Function) }],
    ])
    expect(
      calls.every((call) => {
        return call[2] === input
      })
    ).toBe(true)
    expect(calls[0]?.[3]).toBe(calls[1]?.[3])
  })
  it('should await a callback that gives a promise', async () => {
    const gate = Promise.withResolvers<void>()
    let isSettled = false
    const run = forEachInArrayAsync([1], () => {
      return gate.promise
    }).then(() => {
      isSettled = true
    })
    await flush()
    expect(isSettled).toBe(false)
    gate.resolve()
    await run
    expect(isSettled).toBe(true)
  })
  it('should call no callback for a hole', async () => {
    const sparse: number[] = []
    sparse[0] = 1
    sparse[2] = 3
    const seen: number[] = []
    await forEachInArrayAsync(sparse, (_value, index) => {
      seen.push(index)
    })
    expect(seen).toEqual([0, 2])
  })
  it('should handle an empty input', async () => {
    const seen: unknown[] = []
    await forEachInArrayAsync([], (value) => {
      seen.push(value)
    })
    expect(seen).toEqual([])
  })
  it('should run at most concurrency callbacks at once', async () => {
    const gates = [0, 1, 2, 3, 4].map(() => {
      return Promise.withResolvers<void>()
    })
    const started: number[] = []
    let running = 0
    let peak = 0
    const run = forEachInArrayAsync(
      gates,
      async (_gate, index) => {
        started.push(index)
        running++
        peak = Math.max(peak, running)
        await gates[index]?.promise
        running--
      },
      { concurrency: 2 }
    )
    await flush()
    expect(started).toEqual([0, 1])
    gates[0]?.resolve()
    await flush()
    expect(started).toEqual([0, 1, 2])
    for (const gate of gates) {
      gate.resolve()
      await flush()
    }
    await run
    expect(started).toEqual([0, 1, 2, 3, 4])
    expect(peak).toBe(2)
  })
  it('should start no callback after stop', async () => {
    const gates = [0, 1, 2].map(() => {
      return Promise.withResolvers<void>()
    })
    const started: number[] = []
    const finished: number[] = []
    const run = forEachInArrayAsync(
      [0, 1, 2],
      async (value, _index, _array, ctx) => {
        started.push(value)
        await gates[value]?.promise
        finished.push(value)
        if (value === 0) {
          ctx.stop()
        }
      },
      { concurrency: 2 }
    )
    await flush()
    gates[0]?.resolve()
    await flush()
    expect(started).toEqual([0, 1])
    gates[1]?.resolve()
    await run
    expect(finished).toEqual([0, 1])
    expect(started).toEqual([0, 1])
  })
  it('should start no callback after a stop before the first await, with no concurrency', async () => {
    const early: number[] = []
    await forEachInArrayAsync([1, 2, 3], async (value, _index, _array, ctx) => {
      early.push(value)
      ctx.stop()
    })
    expect(early).toEqual([1])
    const late: number[] = []
    await forEachInArrayAsync([1, 2, 3], async (value, _index, _array, ctx) => {
      late.push(value)
      await Promise.resolve()
      ctx.stop()
    })
    expect(late).toEqual([1, 2, 3])
  })
  it('should reject when a callback rejects or throws, leaving no rejection unhandled', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)
    const started: number[] = []
    await expect(
      forEachInArrayAsync(
        [1, 2, 3],
        async (value) => {
          started.push(value)
          throw new Error(`rejected ${value}`)
        },
        { concurrency: 1 }
      )
    ).rejects.toThrow('rejected 1')
    expect(started).toEqual([1])
    await expect(
      forEachInArrayAsync([1, 2], (value) => {
        throw new Error(`thrown ${value}`)
      })
    ).rejects.toThrow('thrown 1')
    await flush()
    process.off('unhandledRejection', onUnhandled)
    expect(unhandled).toEqual([])
  })
  it('should reject with a RangeError on a concurrency that is not a whole number above 0', async () => {
    const seen: unknown[] = []
    for (const concurrency of [0, -1, 1.5, Number.NaN, Number.NEGATIVE_INFINITY]) {
      await expect(
        forEachInArrayAsync(
          [1],
          (value) => {
            seen.push(value)
          },
          { concurrency }
        )
      ).rejects.toThrow(RangeError)
    }
    expect(seen).toEqual([])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(forEachInArrayAsync(numbers, visit)).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInArrayAsync(numbers, async () => {
            await Promise.resolve()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take a callback that gives a value', () => {
      typeOnly(() => {
        const list: unknown[] = []
        expectTypeOf(
          forEachInArrayAsync(numbers, (value) => {
            return list.push(value)
          })
        ).toEqualTypeOf<Promise<void>>()
        expectTypeOf(
          forEachInArrayAsync(numbers, async (value) => {
            return value * 2
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        forEachInArrayAsync(readonlyNumbers, (value) => {
          expectTypeOf(value).toEqualTypeOf<number>()
        })
        forEachInArrayAsync([1, 2, 3] as const, (value) => {
          expectTypeOf(value).toEqualTypeOf<1 | 2 | 3>()
        })
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEachInArrayAsync(numbers, (value, index, container) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(container).toEqualTypeOf<readonly number[]>()
        })
      })
    })

    it('should give the stop context last', () => {
      typeOnly(() => {
        expectTypeOf(
          forEachInArrayAsync(numbers, (value, index, container, ctx) => {
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            ctx.stop()
          })
        ).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(forEachInArrayAsync(numbers, visit, { concurrency: 2 })).toEqualTypeOf<Promise<void>>()
        expectTypeOf(forEachInArrayAsync(numbers, visit, {})).toEqualTypeOf<Promise<void>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a Set is no array
        forEachInArrayAsync(new Set([1]), visit)
        // @ts-expect-error the callback takes the values
        forEachInArrayAsync(numbers, visitText)
        // @ts-expect-error concurrency is a number
        forEachInArrayAsync(numbers, visit, { concurrency: '2' })
        // @ts-expect-error no such option
        forEachInArrayAsync(numbers, visit, { limit: 2 })
      })
    })
  })
})
