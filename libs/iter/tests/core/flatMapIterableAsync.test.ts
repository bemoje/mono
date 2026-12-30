import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapIterableAsync } from '../../src/core/flatMapIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: number[]
declare const set: Set<number>
declare const generator: Generator<number>
declare const toTexts: (value: unknown) => string[]
declare const giveNumberLater: () => Promise<number>

describe(flatMapIterableAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await collect(
            flatMapIterableAsync(['ab', 'c'], async (word) => {
              return word
            })
          ),
          ['ab', 'c'],
          'a string, one value'
        )
      })()
    ).resolves.toBeUndefined()
  })
  async function collect<T>(iterable: AsyncIterable<T>) {
    const values: T[] = []
    for await (const value of iterable) {
      values.push(value)
    }
    return values
  }

  it('should give what the mapper gives for each value, one after another, in order', async () => {
    expect(
      await collect(
        flatMapIterableAsync([1, 2, 3], (value) => {
          return [value, value * 10]
        })
      )
    ).toEqual([1, 10, 2, 20, 3, 30])
    expect(
      await collect(
        flatMapIterableAsync([1, 2, 3], (value) => {
          return value === 2 ? [] : [value]
        })
      )
    ).toEqual([1, 3])
  })
  it('should take any iterable from the mapper: an array, a Set, a generator, and a string as one value', async () => {
    function* generated() {
      yield 3
    }
    const mappers: (() => Iterable<number | string>)[] = [
      () => {
        return [1]
      },
      () => {
        return new Set([2])
      },
      generated,
      () => {
        return 'ab'
      },
    ]
    expect(
      await collect(
        flatMapIterableAsync(mappers, (mapper) => {
          return mapper()
        })
      )
    ).toEqual([1, 2, 3, 'ab'])
  })
  it('should hand the callback (value, index)', async () => {
    const calls: unknown[][] = []
    await collect(
      flatMapIterableAsync(['a', 'b'], (...args) => {
        calls.push(args)
        return []
      })
    )
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should await a mapper that gives a promise', async () => {
    expect(
      await collect(
        flatMapIterableAsync([1, 2], async (value) => {
          return [value, value]
        })
      )
    ).toEqual([1, 1, 2, 2])
  })
  it('should handle an empty input', async () => {
    expect(
      await collect(
        flatMapIterableAsync([], () => {
          return [1]
        })
      )
    ).toEqual([])
  })
  it('should read its input only as it is asked', async () => {
    const log: string[] = []
    function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    const result = flatMapIterableAsync(source(), (value) => {
      log.push(`map${value}`)
      return [value, value]
    })
    expect(log).toEqual([])
    await result.next()
    expect(log).toEqual(['read1', 'map1'])
    await result.next()
    expect(log).toEqual(['read1', 'map1'])
    await result.next()
    expect(log).toEqual(['read1', 'map1', 'read2', 'map2'])
  })
  it('should be its own iterator', async () => {
    const result = flatMapIterableAsync([1, 2], (value) => {
      return [value]
    })
    expect(result[Symbol.asyncIterator]()).toBe(result)
    await result.next()
    expect(await collect(result)).toEqual([2])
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
      flatMapIterableAsync(source(), async (value) => {
        log.push(`start${value}`)
        await Promise.resolve()
        log.push(`end${value}`)
        return [1]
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
    const result = flatMapIterableAsync(source(), () => {
      return [1]
    })
    await result.next()
    await result.return?.()
    expect(closed).toEqual(['closed'])
  })
  it('should hand the mapper a promise as it is', async () => {
    const result = await Array.fromAsync(
      flatMapIterableAsync([Promise.resolve(1)], (promise) => {
        expectTypeOf(promise).toEqualTypeOf<Promise<number>>()
        return [
          promise.then((value) => {
            return value + 1
          }),
        ]
      })
    )
    expect(result).toEqual([2])
    expectTypeOf(result).toEqualTypeOf<number[]>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterableAsync(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(
          flatMapIterableAsync(numbers, async (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapIterableAsync([1, 2] as const, (value) => {
            return [value]
          })
        ).toEqualTypeOf<AsyncIterableIterator<1 | 2>>()
        expectTypeOf(flatMapIterableAsync(set, toTexts)).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(flatMapIterableAsync(generator, toTexts)).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapIterableAsync(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error a number is not iterable
        flatMapIterableAsync(1, toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapIterableAsync(numbers, giveNumberLater)
        // @ts-expect-error a lazy form takes no options
        flatMapIterableAsync(numbers, toTexts, { concurrency: 2 })
      })
    })
  })
})
