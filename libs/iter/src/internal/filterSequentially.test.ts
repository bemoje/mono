import { describe } from 'vitest'
import { expect } from 'vitest'
import { filterSequentially } from './filterSequentially'
import { it } from 'vitest'

async function* asyncOf<T>(values: T[]) {
  yield* values
}

describe(filterSequentially.name, () => {
  it('should keep the values the predicate holds for, in order, of a sync or an async input', async () => {
    const isOdd = (value: number) => {
      return value % 2 === 1
    }
    expect(await Array.fromAsync(filterSequentially([1, 2, 3], isOdd))).toEqual([1, 3])
    expect(
      await Array.fromAsync(
        filterSequentially(asyncOf([1, 2, 3]), async (value) => {
          return isOdd(value)
        })
      )
    ).toEqual([1, 3])
  })
  it('should hand the predicate (value, index)', async () => {
    const calls: unknown[][] = []
    await Array.fromAsync(
      filterSequentially(['a', 'b'], (...args) => {
        calls.push(args)
        return true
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
        filterSequentially([], () => {
          return true
        })
      )
    ).toEqual([])
  })
  it('should await each predicate before the next value is read', async () => {
    const log: string[] = []
    function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    await Array.fromAsync(
      filterSequentially(source(), async (value) => {
        log.push(`start${value}`)
        await Promise.resolve()
        log.push(`end${value}`)
        return true
      })
    )
    expect(log).toEqual(['read1', 'start1', 'end1', 'read2', 'start2', 'end2'])
  })
  it('should read its input only as it is asked', async () => {
    const read: number[] = []
    async function* source() {
      for (const value of [1, 2, 3, 4]) {
        read.push(value)
        yield value
      }
    }
    const result = filterSequentially(source(), (value) => {
      return value % 2 === 0
    })
    expect(read).toEqual([])
    expect((await result.next()).value).toBe(2)
    expect(read).toEqual([1, 2])
  })
  it('should be its own iterator', async () => {
    const result = filterSequentially([1, 2], () => {
      return true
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
      const result = filterSequentially(source, () => {
        return true
      })
      await result.next()
      await result.return(undefined)
    }
    expect(closed).toEqual(['sync', 'async'])
  })
})
