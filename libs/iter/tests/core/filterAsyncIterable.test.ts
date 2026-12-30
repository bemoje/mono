import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterAsyncIterable } from '../../src/core/filterAsyncIterable'
import { it } from 'vitest'

async function* asyncOf<T>(values: T[]) {
  yield* values
}

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: AsyncGenerator<number | string>
declare const asyncIterable: AsyncIterable<number>
declare const keep: () => boolean

describe(filterAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await Array.fromAsync(
            filterAsyncIterable(asyncOf([1, 2, 3, 4]), (value) => {
              return value % 2 === 0
            })
          ),
          [2, 4],
          'even'
        )
      })()
    ).resolves.toBeUndefined()
  })
  it('should keep the values the predicate holds for, in order', async () => {
    expect(
      await Array.fromAsync(
        filterAsyncIterable(asyncOf([3, 1, 2, 4]), (value) => {
          return value > 1
        })
      )
    ).toEqual([3, 2, 4])
  })
  it('should hand the callback (value, index)', async () => {
    const seen: [string, number][] = []
    const result = await Array.fromAsync(
      filterAsyncIterable(asyncOf(['a', 'b', 'c']), (value, index) => {
        seen.push([value, index])
        return index !== 1
      })
    )
    expect(seen).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ])
    expect(result).toEqual(['a', 'c'])
  })
  it('should await a predicate that gives a promise', async () => {
    expect(
      await Array.fromAsync(
        filterAsyncIterable(asyncOf([1, 2, 3]), async (value) => {
          return value > 1
        })
      )
    ).toEqual([2, 3])
  })
  it('should handle an empty input', async () => {
    expect(
      await Array.fromAsync(
        filterAsyncIterable(asyncOf([]), () => {
          return true
        })
      )
    ).toEqual([])
  })
  it('should read its input only as it is asked', async () => {
    const pulled: number[] = []
    async function* source() {
      for (const value of [1, 2, 3, 4]) {
        pulled.push(value)
        yield value
      }
    }
    const result = filterAsyncIterable(source(), (value) => {
      return value % 2 === 0
    })
    expect(pulled).toEqual([])
    expect((await result.next()).value).toBe(2)
    expect(pulled).toEqual([1, 2])
  })
  it('should be its own iterator', async () => {
    const result = filterAsyncIterable(asyncOf([1, 2]), () => {
      return true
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
      filterAsyncIterable(source(), async (value) => {
        log.push(`start${value}`)
        await Promise.resolve()
        log.push(`end${value}`)
        return true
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
    const result = filterAsyncIterable(source(), () => {
      return true
    })
    await result.next()
    await result.return?.()
    expect(closed).toEqual(['closed'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          filterAsyncIterable(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
        expectTypeOf(
          filterAsyncIterable(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterAsyncIterable(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterAsyncIterable(asyncIterable, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterAsyncIterable(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        filterAsyncIterable([1], () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterAsyncIterable(mixed, async () => {
          return 'yes'
        })
        // @ts-expect-error a lazy form takes no options
        filterAsyncIterable(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
