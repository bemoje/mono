import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { mapSequentially } from './mapSequentially'

async function* asyncOf<T>(values: T[]) {
  yield* values
}

describe(mapSequentially.name, () => {
  it('should map each value, in order, of a sync or an async input', async () => {
    expect(
      await Array.fromAsync(
        mapSequentially([1, 2], (value) => {
          return value * 10
        })
      )
    ).toEqual([10, 20])
    expect(
      await Array.fromAsync(
        mapSequentially(asyncOf([1, 2]), async (value) => {
          return value * 10
        })
      )
    ).toEqual([10, 20])
  })
  it('should hand the mapper (value, index)', async () => {
    const calls: unknown[][] = []
    await Array.fromAsync(
      mapSequentially(['a', 'b'], (...args) => {
        calls.push(args)
      })
    )
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should handle an empty input', async () => {
    expect(
      await Array.fromAsync(
        mapSequentially([], () => {
          return 1
        })
      )
    ).toEqual([])
  })
  it('should await each mapper before the next value is read', async () => {
    const log: string[] = []
    function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    await Array.fromAsync(
      mapSequentially(source(), async (value) => {
        log.push(`start${value}`)
        await Promise.resolve()
        log.push(`end${value}`)
      })
    )
    expect(log).toEqual(['read1', 'start1', 'end1', 'read2', 'start2', 'end2'])
  })
  it('should read its input only as it is asked', async () => {
    const read: number[] = []
    async function* source() {
      for (const value of [1, 2, 3]) {
        read.push(value)
        yield value
      }
    }
    const result = mapSequentially(source(), (value) => {
      return value * 10
    })
    expect(read).toEqual([])
    expect((await result.next()).value).toBe(10)
    expect(read).toEqual([1])
  })
  it('should be its own iterator', async () => {
    const result = mapSequentially([1, 2], (value) => {
      return value
    })
    expect(result[Symbol.asyncIterator]()).toBe(result)
    expect(await Array.fromAsync(result)).toEqual([1, 2])
    expect(await Array.fromAsync(result)).toEqual([])
  })
  it('should close a sync or an async input when the reader stops early', async () => {
    const closed: string[] = []
    function* syncSource() {
      try {
        yield* [1, 2]
      } finally {
        closed.push('sync')
      }
    }
    async function* asyncSource() {
      try {
        yield* [1, 2]
      } finally {
        closed.push('async')
      }
    }
    for (const source of [syncSource(), asyncSource()]) {
      const result = mapSequentially(source, (value) => {
        return value
      })
      await result.next()
      await result.return(undefined)
    }
    expect(closed).toEqual(['sync', 'async'])
  })
})
