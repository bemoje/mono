import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapAsyncIterable } from '../../src/core/flatMapAsyncIterable'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const numbers: AsyncGenerator<number>
declare const asyncIterable: AsyncIterable<number>
declare const toTexts: (value: unknown) => string[]
declare const giveNumberLater: () => Promise<number>

describe(flatMapAsyncIterable.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await collect(
            flatMapAsyncIterable(
              (async function* () {
                yield* ['ab', 'c']
              })(),
              async (word) => {
                return word
              }
            )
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
        flatMapAsyncIterable(
          (async function* () {
            yield* [1, 2, 3]
          })(),
          (value) => {
            return [value, value * 10]
          }
        )
      )
    ).toEqual([1, 10, 2, 20, 3, 30])
    expect(
      await collect(
        flatMapAsyncIterable(
          (async function* () {
            yield* [1, 2, 3]
          })(),
          (value) => {
            return value === 2 ? [] : [value]
          }
        )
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
        flatMapAsyncIterable(
          (async function* () {
            yield* mappers
          })(),
          (mapper) => {
            return mapper()
          }
        )
      )
    ).toEqual([1, 2, 3, 'ab'])
  })
  it('should hand the callback (value, index)', async () => {
    const calls: unknown[][] = []
    await collect(
      flatMapAsyncIterable(
        (async function* () {
          yield* ['a', 'b']
        })(),
        (...args) => {
          calls.push(args)
          return []
        }
      )
    )
    expect(calls).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
  it('should await a mapper that gives a promise', async () => {
    expect(
      await collect(
        flatMapAsyncIterable(
          (async function* () {
            yield* [1, 2]
          })(),
          async (value) => {
            return [value, value]
          }
        )
      )
    ).toEqual([1, 1, 2, 2])
  })
  it('should take a mapper that gives a promise of a list or a plain list, of different types', async () => {
    const source = async function* () {
      yield* [1, 2]
    }
    const result = await Array.fromAsync(
      flatMapAsyncIterable(source(), (value) => {
        return value > 1 ? Promise.resolve([`${value}`]) : [value]
      })
    )
    expect(result).toEqual([1, '2'])
    expectTypeOf(result).toEqualTypeOf<(string | number)[]>()
  })
  it('should handle an empty input', async () => {
    expect(
      await collect(
        flatMapAsyncIterable(
          (async function* () {
            yield* []
          })(),
          () => {
            return [1]
          }
        )
      )
    ).toEqual([])
  })
  it('should read its input only as it is asked', async () => {
    const log: string[] = []
    async function* source() {
      for (const value of [1, 2]) {
        log.push(`read${value}`)
        yield value
      }
    }
    const result = flatMapAsyncIterable(source(), (value) => {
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
    const result = flatMapAsyncIterable(
      (async function* () {
        yield* [1, 2]
      })(),
      (value) => {
        return [value]
      }
    )
    expect(result[Symbol.asyncIterator]()).toBe(result)
    await result.next()
    expect(await collect(result)).toEqual([2])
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
      flatMapAsyncIterable(source(), async (value) => {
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
    async function* source() {
      try {
        yield* [1, 2]
      } finally {
        closed.push('closed')
      }
    }
    const result = flatMapAsyncIterable(source(), () => {
      return [1]
    })
    await result.next()
    await result.return?.()
    expect(closed).toEqual(['closed'])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(
          flatMapAsyncIterable(numbers, (value) => {
            return [String(value)]
          })
        ).toEqualTypeOf<AsyncIterableIterator<string>>()
        expectTypeOf(
          flatMapAsyncIterable(numbers, async (value) => {
            return new Set([value])
          })
        ).toEqualTypeOf<AsyncIterableIterator<number>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapAsyncIterable(asyncIterable, toTexts)).toEqualTypeOf<AsyncIterableIterator<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMapAsyncIterable(numbers, (value, index) => {
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(index).toEqualTypeOf<number>()
          return []
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is no AsyncIterable
        flatMapAsyncIterable([1], toTexts)
        // @ts-expect-error the mapper gives an iterable
        flatMapAsyncIterable(numbers, giveNumberLater)
        // @ts-expect-error it takes no options
        flatMapAsyncIterable(numbers, toTexts, { concurrency: 2 })
      })
    })
  })
})
