import { describe } from 'vitest'
import { expect } from 'vitest'
import { flatMapSequentially } from './flatMapSequentially'
import { it } from 'vitest'

async function* asyncOf<T>(values: T[]) {
  yield* values
}

describe(flatMapSequentially.name, () => {
  it('should give what the mapper gives for each value, one after another, of a sync or an async input', async () => {
    expect(
      await Array.fromAsync(
        flatMapSequentially([1, 2], (value) => {
          return [value, value * 10]
        })
      )
    ).toEqual([1, 10, 2, 20])
    expect(
      await Array.fromAsync(
        flatMapSequentially(asyncOf(['ab', 'c']), async (word) => {
          return word
        })
      )
    ).toEqual(['a', 'b', 'c'])
  })
  it('should hand the mapper (value, index)', async () => {
    const calls: unknown[][] = []
    await Array.fromAsync(
      flatMapSequentially(['a', 'b'], (...args) => {
        calls.push(args)
        return []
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
        flatMapSequentially([], () => {
          return [1]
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
      flatMapSequentially(source(), async (value) => {
        log.push(`start${value}`)
        await Promise.resolve()
        log.push(`end${value}`)
        return []
      })
    )
    expect(log).toEqual(['read1', 'start1', 'end1', 'read2', 'start2', 'end2'])
  })
  it('should read its input only as it is asked', async () => {
    const log: string[] = []
    async function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    const result = flatMapSequentially(source(), (value) => {
      log.push(`map${value}`)
      return [value, value]
    })
    expect(log).toEqual([])
    await result.next()
    await result.next()
    expect(log).toEqual(['read1', 'map1'])
    await result.next()
    expect(log).toEqual(['read1', 'map1', 'read2', 'map2'])
  })
  it('should be its own iterator', async () => {
    const result = flatMapSequentially([1, 2], (value) => {
      return [value]
    })
    expect(result[Symbol.asyncIterator]()).toBe(result)
    await result.next()
    expect(await Array.fromAsync(result)).toEqual([2])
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
      const result = flatMapSequentially(source, (value) => {
        return [value]
      })
      await result.next()
      await result.return(undefined)
    }
    expect(closed).toEqual(['sync', 'async'])
  })
})
