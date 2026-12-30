import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapIterableAsync } from '../../src/core/mapIterableAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>

describe(mapIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await Array.fromAsync(
            mapIterableAsync([1, 2, 3], (value) => {
              return value * 10
            })
          ),
          [10, 20, 30],
          'times ten'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should map each value, in order', async () => {
    expect(
      await Array.fromAsync(
        mapIterableAsync([3, 1, 2], (value) => {
          return value * 10
        })
      )
    ).toEqual([30, 10, 20])
  })
  it('should hand the callback (value, index)', async () => {
    const seen: [string, number][] = []
    const result = await Array.fromAsync(
      mapIterableAsync(['a', 'b'], (value, index) => {
        seen.push([value, index])
        return `${value}${index}`
      })
    )
    expect(seen).toEqual([
      ['a', 0],
      ['b', 1],
    ])
    expect(result).toEqual(['a0', 'b1'])
  })
  it('should await a mapper that gives a promise', async () => {
    expect(
      await Array.fromAsync(
        mapIterableAsync([1, 2], async (value) => {
          return value * 10
        })
      )
    ).toEqual([10, 20])
  })
  it('should handle an empty input', async () => {
    expect(
      await Array.fromAsync(
        mapIterableAsync([], () => {
          return 1
        })
      )
    ).toEqual([])
  })
  it('should read its input only as it is asked', async () => {
    const pulled: number[] = []
    function* source() {
      for (const value of [1, 2, 3]) {
        pulled.push(value)
        yield value
      }
    }
    const result = mapIterableAsync(source(), (value) => {
      return value * 10
    })
    expect(pulled).toEqual([])
    expect((await result.next()).value).toBe(10)
    expect(pulled).toEqual([1])
  })
  it('should be its own iterator', async () => {
    const result = mapIterableAsync([1, 2], (value) => {
      return value
    })
    expect(result[Symbol.asyncIterator]()).toBe(result)
    expect(await Array.fromAsync(result)).toEqual([1, 2])
    expect(await Array.fromAsync(result)).toEqual([])
  })
  it('should await each callback before the next value is read', async () => {
    const log: string[] = []
    function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    await Array.fromAsync(
      mapIterableAsync(source(), async (value) => {
        log.push(`start${value}`)
        await Promise.resolve()
        log.push(`end${value}`)
        return 1
      })
    )
    expect(log).toEqual(['read1', 'start1', 'end1', 'read2', 'start2', 'end2'])
  })
  it('should close its input when the reader stops early', async () => {
    const closed: string[] = []
    function* source() {
      try {
        yield* [1, 2]
      } finally {
        closed.push('closed')
      }
    }
    const result = mapIterableAsync(source(), () => {
      return 1
    })
    await result.next()
    await result.return?.()
    expect(closed).toEqual(['closed'])
  })
  it('should hand the mapper a promise as it is', async () => {
    const result = await Array.fromAsync(
      mapIterableAsync([Promise.resolve(1)], (promise) => {
        expectTypeOf(promise).toEqualTypeOf<Promise<number>>()
        return promise.then((value) => {
          return value + 1
        })
      })
    )
    expect(result).toEqual([2])
    expectTypeOf(result).toEqualTypeOf<number[]>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapIterableAsync(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(
          mapIterableAsync(numbers, async (value) => {
            return String(value)
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        const toText = (value: unknown) => {
          return String(value)
        }
        expectTypeOf(
          mapIterableAsync([1, 2] as const, (value) => {
            return value
          })
        ).toEqualTypeOf<AsyncIterableIterator<1 | 2>>()
        expectTypeOf(mapIterableAsync(set, toText)).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(mapIterableAsync(generator, toText)).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapIterableAsync(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        mapIterableAsync(1, String)
        // @ts-expect-error a lazy form takes no options
        mapIterableAsync(numbers, String, { concurrency: 2 })
      })
    })
  })
})
