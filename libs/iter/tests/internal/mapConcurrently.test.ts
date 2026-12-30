import assert from 'node:assert'
import { describe } from 'vitest'
import { enumerate } from '../../src/internal/enumerate'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapConcurrently } from '../../src/internal/mapConcurrently'
import { presentEntries } from '../../src/internal/presentEntries'

// Lets every promise that can run, run: no timer, so no clock to wait on
const settle = async () => {
  for (let turn = 0; turn < 20; turn++) {
    await Promise.resolve()
  }
}

const gatesOf = (count: number) => {
  return Array.from({ length: count }, () => {
    return Promise.withResolvers<number>()
  })
}

describe(mapConcurrently.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        const doubled = await mapConcurrently(presentEntries([1, 2, 3]), async (value) => {
          return value * 2
        })
        assert.deepStrictEqual(doubled, [2, 4, 6], 'in order')
        const untilTwo = await mapConcurrently(
          presentEntries([1, 2, 3]),
          (value, _index, ctx) => {
            if (value === 2) {
              ctx.stop()
            }
            return value
          },
          { concurrency: 1 }
        )
        assert.deepStrictEqual(untilTwo, [1, 2], 'stopped')
      })()
    ).resolves.toBeUndefined()
  })

  it('should give the results in the input order', async () => {
    const gates = gatesOf(3)
    const result = mapConcurrently(presentEntries(gates), (gate) => {
      return gate.promise
    })
    gates[2]?.resolve(2)
    gates[0]?.resolve(0)
    gates[1]?.resolve(1)
    expect(await result).toEqual([0, 1, 2])
  })

  it('should start all at once with no concurrency, each up to its first await before the next', async () => {
    const events: string[] = []
    const result = mapConcurrently(presentEntries([0, 1, 2]), async (value) => {
      events.push(`start ${value}`)
      await Promise.resolve()
      events.push(`end ${value}`)
    })
    expect(events).toEqual(['start 0', 'start 1', 'start 2'])
    await result
    expect(events).toEqual(['start 0', 'start 1', 'start 2', 'end 0', 'end 1', 'end 2'])
  })

  it('should run at most concurrency at once, starting the next in index order when one finishes', async () => {
    const gates = gatesOf(4)
    const started: number[] = []
    let running = 0
    let mostRunning = 0
    const result = mapConcurrently(
      presentEntries(gates),
      async (gate, index) => {
        started.push(index)
        running++
        mostRunning = Math.max(mostRunning, running)
        const value = await gate.promise
        running--
        return value
      },
      { concurrency: 2 }
    )
    await settle()
    expect(started).toEqual([0, 1])
    gates[1]?.resolve(1)
    await settle()
    expect(started).toEqual([0, 1, 2])
    gates[0]?.resolve(0)
    await settle()
    expect(started).toEqual([0, 1, 2, 3])
    gates[2]?.resolve(2)
    gates[3]?.resolve(3)
    expect(await result).toEqual([0, 1, 2, 3])
    expect(mostRunning).toBe(2)
  })

  it('should reject with a RangeError on a concurrency that is not a whole number above 0, starting none', async () => {
    let calls = 0
    const count = () => {
      calls++
    }
    for (const concurrency of [0, -1, 1.5, Number.NaN, Number.NEGATIVE_INFINITY]) {
      const result = mapConcurrently(presentEntries([1]), count, { concurrency })
      await expect(result).rejects.toThrow(RangeError)
    }
    await expect(mapConcurrently(presentEntries([1]), count, { concurrency: 0 })).rejects.toThrow(
      'concurrency must be a whole number above 0, or Infinity, got 0'
    )
    expect(calls).toBe(0)
  })

  it('should start none after a rejection or a synchronous throw', async () => {
    const started: number[] = []
    const rejecting = async (value: number) => {
      started.push(value)
      throw new Error(`rejected ${value}`)
    }
    await expect(mapConcurrently(presentEntries([0, 1, 2]), rejecting, { concurrency: 1 })).rejects.toThrow(
      'rejected 0'
    )
    expect(started).toEqual([0])
    const thrown: number[] = []
    const throwing = (value: number) => {
      thrown.push(value)
      throw new Error(`thrown ${value}`)
    }
    await expect(mapConcurrently(presentEntries([0, 1, 2]), throwing)).rejects.toThrow('thrown 0')
    expect(thrown).toEqual([0])
  })

  it('should reject with the first rejection, leaving none unhandled', async () => {
    const unhandled: unknown[] = []
    const record = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', record)
    const gates = gatesOf(3)
    const result = mapConcurrently(presentEntries(gates), (gate) => {
      return gate.promise
    })
    gates[1]?.reject(new Error('first'))
    gates[0]?.reject(new Error('second'))
    gates[2]?.reject(new Error('third'))
    await expect(result).rejects.toThrow('first')
    // Node reports an unhandled rejection once the microtasks have run
    await new Promise((resolve) => {
      setImmediate(resolve)
    })
    process.off('unhandledRejection', record)
    expect(unhandled).toEqual([])
  })

  it('should start none after ctx.stop(), giving the results of those started', async () => {
    const gates = gatesOf(4)
    const started: number[] = []
    const result = mapConcurrently(
      presentEntries(gates),
      async (gate, index, ctx) => {
        started.push(index)
        const value = await gate.promise
        if (index === 1) {
          ctx.stop()
        }
        return value
      },
      { concurrency: 2 }
    )
    gates[1]?.resolve(1)
    await settle()
    gates[0]?.resolve(0)
    expect(await result).toEqual([0, 1])
    expect(started).toEqual([0, 1])

    const startedAtOnce: number[] = []
    const stoppedEarly = await mapConcurrently(presentEntries([0, 1, 2, 3]), async (value, _index, ctx) => {
      startedAtOnce.push(value)
      if (value === 1) {
        ctx.stop()
      }
      await Promise.resolve()
      return value
    })
    expect(stoppedEarly).toEqual([0, 1])
    expect(startedAtOnce).toEqual([0, 1])
  })

  it('should take Infinity as no limit', async () => {
    const started: number[] = []
    const result = mapConcurrently(
      presentEntries([0, 1, 2]),
      async (value) => {
        started.push(value)
        await Promise.resolve()
        return value
      },
      { concurrency: Number.POSITIVE_INFINITY }
    )
    expect(started).toEqual([0, 1, 2])
    expect(await result).toEqual([0, 1, 2])
  })

  describe('what it reads', () => {
    const endless = () => {
      const seen = { read: 0, isClosed: false }
      function* count() {
        try {
          for (;;) {
            yield seen.read++
          }
        } finally {
          seen.isClosed = true
        }
      }
      return { seen, entries: enumerate(count()) }
    }

    it('should read an entry only when its callback can start', async () => {
      const { seen, entries } = endless()
      const gates = gatesOf(3)
      const result = mapConcurrently(
        entries,
        async (_value, index, ctx) => {
          await gates[index]?.promise
          if (index === 2) {
            ctx.stop()
          }
        },
        { concurrency: 2 }
      )
      await settle()
      expect(seen.read).toBe(2)
      gates[0]?.resolve(0)
      await settle()
      expect(seen.read).toBe(3)
      gates[2]?.resolve(2)
      gates[1]?.resolve(1)
      expect(await result).toHaveLength(3)
      expect(seen).toEqual({ read: 3, isClosed: true })
    })

    it('should read no further, and close the entries, after a stop or a throw before the first await', async () => {
      const stopped = endless()
      const results = await mapConcurrently(stopped.entries, (value, _index, ctx) => {
        ctx.stop()
        return value
      })
      expect(results).toEqual([0])
      const failed = endless()
      const throwing = () => {
        throw new Error('thrown')
      }
      await expect(mapConcurrently(failed.entries, throwing)).rejects.toThrow('thrown')
      for (const { seen } of [stopped, failed]) {
        expect(seen.isClosed).toBe(true)
        expect(seen.read).toBe(1)
      }
    })

    it('should close the entries once, and start none, after a late rejection', async () => {
      const seen = { read: 0, closed: 0 }
      const numbers: Iterable<number> = {
        [Symbol.iterator]: () => {
          return {
            next: () => {
              return { done: false, value: seen.read++ }
            },
            return: () => {
              seen.closed++
              return { done: true, value: undefined }
            },
          }
        },
      }
      const gates = gatesOf(2)
      const result = mapConcurrently(
        enumerate(numbers),
        (_value, index) => {
          return gates[index]?.promise
        },
        { concurrency: 2 }
      )
      gates[1]?.reject(new Error('late'))
      await expect(result).rejects.toThrow('late')
      gates[0]?.resolve(0)
      await settle()
      expect(seen).toEqual({ read: 2, closed: 1 })
    })

    it('should reject with what reading an entry throws, starting no callback after it', async () => {
      function* broken(): Generator<number> {
        yield 1
        throw new Error('unreadable')
      }
      const started: number[] = []
      const result = mapConcurrently(enumerate(broken()), async (value) => {
        started.push(value)
      })
      await expect(result).rejects.toThrow('unreadable')
      expect(started).toEqual([1])
    })
  })

  describe('a sparse array', () => {
    it('should call the callback for no hole, keeping the input indexes, with or without a concurrency', async () => {
      const sparse: number[] = []
      sparse[1] = 10
      sparse[3] = 30
      sparse.length = 5
      for (const options of [undefined, { concurrency: 1 }, { concurrency: 2 }]) {
        const called: number[] = []
        const results = await mapConcurrently(
          presentEntries(sparse),
          (value, index) => {
            called.push(index)
            return value * 2
          },
          options
        )
        expect(called).toEqual([1, 3])
        expect(Object.keys(results)).toEqual(['1', '3'])
        expect([results[1], results[3]]).toEqual([20, 60])
      }
    })

    it('should call the callback for none of an array of only holes', async () => {
      let calls = 0
      const count = () => {
        calls++
      }
      const holes: number[] = []
      holes.length = 3
      expect(Object.keys(await mapConcurrently(presentEntries(holes), count))).toEqual([])
      expect(Object.keys(await mapConcurrently(presentEntries(holes), count, { concurrency: 2 }))).toEqual([])
      expect(calls).toBe(0)
    })
  })

  it('should give an empty array for an empty input, starting none', async () => {
    let calls = 0
    const count = () => {
      calls++
    }
    expect(await mapConcurrently(presentEntries([]), count)).toEqual([])
    expect(await mapConcurrently(presentEntries([]), count, { concurrency: 2 })).toEqual([])
    expect(calls).toBe(0)
  })

  it('should be typed by what the callback gives', () => {
    const toText = (value: number) => {
      return Promise.resolve(String(value))
    }
    expectTypeOf(mapConcurrently(presentEntries([1]), toText)).toEqualTypeOf<Promise<string[]>>()
  })
})
