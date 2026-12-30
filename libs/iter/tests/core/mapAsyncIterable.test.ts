import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { mapAsyncIterable } from '../../src/core/mapAsyncIterable'

async function* asyncOf<T>(values: T[]) {
  yield* values
}

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>

describe(mapAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await Array.fromAsync(
            mapAsyncIterable(asyncOf([1, 2, 3]), (value) => {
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
        mapAsyncIterable(asyncOf([3, 1, 2]), (value) => {
          return value * 10
        })
      )
    ).toEqual([30, 10, 20])
  })
  it('should hand the callback (value, index)', async () => {
    const seen: [string, number][] = []
    const result = await Array.fromAsync(
      mapAsyncIterable(asyncOf(['a', 'b']), (value, index) => {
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
        mapAsyncIterable(asyncOf([1, 2]), async (value) => {
          return value * 10
        })
      )
    ).toEqual([10, 20])
  })
  it('should handle an empty input', async () => {
    expect(
      await Array.fromAsync(
        mapAsyncIterable(asyncOf([]), () => {
          return 1
        })
      )
    ).toEqual([])
  })
  it('should read its input only as it is asked', async () => {
    const pulled: number[] = []
    async function* source() {
      for (const value of [1, 2, 3]) {
        pulled.push(value)
        yield value
      }
    }
    const result = mapAsyncIterable(source(), (value) => {
      return value * 10
    })
    expect(pulled).toEqual([])
    expect((await result.next()).value).toBe(10)
    expect(pulled).toEqual([1])
  })
  it('should be its own iterator', async () => {
    const result = mapAsyncIterable(asyncOf([1, 2]), (value) => {
      return value
    })
    expect(result[Symbol.asyncIterator]()).toBe(result)
    expect(await Array.fromAsync(result)).toEqual([1, 2])
    expect(await Array.fromAsync(result)).toEqual([])
  })
  it('should await each callback before the next value is read', async () => {
    const log: string[] = []
    async function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    await Array.fromAsync(
      mapAsyncIterable(source(), async (value) => {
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
    async function* source() {
      try {
        yield* [1, 2]
      } finally {
        closed.push('closed')
      }
    }
    const result = mapAsyncIterable(source(), () => {
      return 1
    })
    await result.next()
    await result.return?.()
    expect(closed).toEqual(['closed'])
  })
  it('should take a mapper that gives a promise or a plain value', async () => {
    const result = await Array.fromAsync(
      mapAsyncIterable(asyncOf([1, 2]), (value) => {
        return value > 1 ? Promise.resolve(String(value)) : value
      })
    )
    expect(result).toEqual([1, '2'])
    expectTypeOf(result).toEqualTypeOf<(string | number)[]>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          mapAsyncIterable(numbers, (value) => {
            return String(value)
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(
          mapAsyncIterable(numbers, async (value) => {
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
        expectTypeOf(mapAsyncIterable(asyncIterable, toText)).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        mapAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        mapAsyncIterable([1], String)
        // @ts-expect-error a lazy form takes no options
        mapAsyncIterable(numbers, String, { concurrency: 2 })
      })
    })
  })
})
