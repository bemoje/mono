import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterIterableAsync } from '../../src/core/filterIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const mixed: (number | string)[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const keep: () => boolean

describe(filterIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await Array.fromAsync(
            filterIterableAsync(new Set([1, 2, 3, 4]), (value) => {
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
        filterIterableAsync([3, 1, 2, 4], (value) => {
          return value > 1
        })
      )
    ).toEqual([3, 2, 4])
  })
  it('should hand the callback (value, index)', async () => {
    const seen: [string, number][] = []
    const result = await Array.fromAsync(
      filterIterableAsync(['a', 'b', 'c'], (value, index) => {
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
        filterIterableAsync([1, 2, 3], async (value) => {
          return value > 1
        })
      )
    ).toEqual([2, 3])
  })
  it('should handle an empty input', async () => {
    expect(
      await Array.fromAsync(
        filterIterableAsync([], () => {
          return true
        })
      )
    ).toEqual([])
  })
  it('should read its input only as it is asked', async () => {
    const pulled: number[] = []
    function* source() {
      for (const value of [1, 2, 3, 4]) {
        pulled.push(value)
        yield value
      }
    }
    const result = filterIterableAsync(source(), (value) => {
      return value % 2 === 0
    })
    expect(pulled).toEqual([])
    expect((await result.next()).value).toBe(2)
    expect(pulled).toEqual([1, 2])
  })
  it('should be its own iterator', async () => {
    const result = filterIterableAsync([1, 2], () => {
      return true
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
      filterIterableAsync(source(), async (value) => {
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
    function* source() {
      try {
        yield* [1, 2]
      } finally {
        closed.push('closed')
      }
    }
    const result = filterIterableAsync(source(), () => {
      return true
    })
    await result.next()
    await result.return?.()
    expect(closed).toEqual(['closed'])
  })
  it('should hand the predicate a promise as it is, and give what it resolves to', async () => {
    const result = await Array.fromAsync(
      filterIterableAsync([Promise.resolve(1), Promise.resolve(2)], (promise) => {
        expectTypeOf(promise).toEqualTypeOf<Promise<number>>()
        return promise.then((value) => {
          return value > 1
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
          filterIterableAsync(mixed, (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
        expectTypeOf(
          filterIterableAsync(mixed, async (value) => {
            return value !== ''
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
      })
    })

    it('should not narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterableAsync(mixed, (value): value is number => {
            return typeof value === 'number'
          })
        ).toEqualTypeOf<AsyncIterableIterator<number | string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          filterIterableAsync([1, 2] as const, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<1 | 2>>()
        expectTypeOf(
          filterIterableAsync(set, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
        expectTypeOf(
          filterIterableAsync(generator, () => {
            return true
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterIterableAsync(mixed, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        filterIterableAsync(1, () => {
          return true
        })
        // @ts-expect-error the predicate gives a boolean
        filterIterableAsync(mixed, async () => {
          return 'yes'
        })
        // @ts-expect-error a lazy form takes no options
        filterIterableAsync(mixed, keep, { concurrency: 2 })
      })
    })
  })
})
