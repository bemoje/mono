import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceAsync } from '../src/reduceAsync'
import { reduce } from '../src/reduce'
import { reduceIterableAsync } from '../src/core/reduceIterableAsync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
}
class Scores extends Map<string, number> {}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const mixed: (number | string)[]
declare const scores: Map<string, number>
declare const readonlyScores: ReadonlyMap<string, number>
declare const subScores: Scores
declare const mixedMap: Map<string, number | string>
declare const numberSet: Set<number>
declare const readonlySet: ReadonlySet<number>
declare const mixedSet: Set<number | string>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const sum: (accumulator: number, value: number) => number
declare const pick: (accumulator: 1 | 2 | 3, value: 1 | 2 | 3) => 1 | 2 | 3
declare const join: (accumulator: string, value: number) => string
declare const either: (accumulator: number | string, value: number | string) => number | string
declare const joinEither: (accumulator: string, value: number | string) => string
declare const sumLater: (accumulator: number, value: number) => Promise<number>
declare const joinLater: (accumulator: string, value: number) => Promise<string>
declare const giveText: (accumulator: number, value: number) => string

function* generate() {
  yield 1
}

describe(reduceAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await reduceAsync([1, 2, 3], async (total, value) => {
            return total + value
          }),
          6,
          'an array'
        )
        assert.strictEqual(
          await reduceAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (text, value, key) => {
              return text + key + value
            },
            ''
          ),
          'a1b2',
          'a Map'
        )
        assert.strictEqual(
          await reduceAsync(new Set([1, 2, 3]), async (total, value) => {
            return total + value
          }),
          6,
          'a Set'
        )
        assert.strictEqual(
          await reduceAsync(
            { a: 1, b: 2 },
            async (text, value, key) => {
              return text + key + value
            },
            ''
          ),
          'a1b2',
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const add = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve((args[0] as number) + (args[1] as number))
    }
    const stop = { stop: expect.any(Function) }

    const array = [1, 2, 3]
    expect(await reduceAsync(array, add, 10)).toBe(16)
    expect(calls).toEqual([
      [10, 1, 0, array, stop],
      [11, 2, 1, array, stop],
      [13, 3, 2, array, stop],
    ])
    expect(calls[0]?.[3]).toBe(array)
    expect(array).toEqual([1, 2, 3])

    calls.length = 0
    expect(await reduceAsync(array, add)).toBe(6)
    expect(calls).toEqual([
      [1, 2, 1, array, stop],
      [3, 3, 2, array, stop],
    ])
    expect(calls[0]?.[3]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect(await reduceAsync(map, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 1, 'a', map, stop],
      [11, 2, 'b', map, stop],
    ])
    expect(calls[0]?.[3]).toBe(map)

    calls.length = 0
    expect(await reduceAsync(map, add)).toBe(3)
    expect(calls).toEqual([[1, 2, 'b', map, stop]])

    calls.length = 0
    const set = new Set([1, 2])
    expect(await reduceAsync(set, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 1, 1, set, stop],
      [11, 2, 2, set, stop],
    ])
    expect(calls[0]?.[3]).toBe(set)

    calls.length = 0
    expect(await reduceAsync(set, add)).toBe(3)
    expect(calls).toEqual([[1, 2, 2, set, stop]])

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(await reduceAsync(object, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 1, 'a', object, stop],
      [11, 2, 'b', object, stop],
    ])
    expect(calls[0]?.[3]).toBe(object)

    calls.length = 0
    expect(await reduceAsync(object, add as typeof sumLater)).toBe(3)
    expect(calls).toEqual([[1, 2, 'b', object, stop]])

    await expect(reduceAsync([] as number[], add)).rejects.toThrow(TypeError)
  })

  it('should agree with reduce on a sparse array, call for call', async () => {
    const sparse: number[] = []
    sparse[1] = 10
    sparse[2] = 20
    sparse[4] = 40
    sparse.length = 6
    const syncCalls: unknown[][] = []
    const asyncCalls: unknown[][] = []
    const reduced = reduce(sparse, (accumulator, value, index) => {
      syncCalls.push([accumulator, value, index])
      return accumulator + value
    })
    const reducedAsync = await reduceAsync(sparse, async (accumulator, value, index) => {
      asyncCalls.push([accumulator, value, index])
      return accumulator + value
    })
    expect(asyncCalls).toEqual(syncCalls)
    expect(reducedAsync).toBe(reduced)
  })
  it('should reduce what a collection held at the call, whatever changes in it meanwhile', async () => {
    const add = async (total: number, value: number) => {
      return total + value
    }
    const array = [1, 2, 3]
    const total = reduceAsync(array, add, 0)
    array.shift()
    expect(await total).toBe(6)
    const map = new Map([['a', 1]])
    const totalOfMap = reduceAsync(map, add, 0)
    map.set('b', 2)
    expect(await totalOfMap).toBe(1)
  })

  it('should carry its form for other iterables', () => {
    expect(reduceAsync.iterable).toBe(reduceIterableAsync)
  })

  it('should reject with a TypeError on only holes with no first value', async () => {
    const holes: number[] = []
    holes.length = 2
    await expect(
      reduceAsync(holes, (sum, value) => {
        return sum + value
      })
    ).rejects.toThrow(TypeError)
  })

  it('should hand every reducer the same ctx, and start none after ctx.stop()', async () => {
    const seen: { stop: () => void }[] = []
    const stopAtSecond = async (sum: number, value: number, ...rest: [unknown, unknown, { stop: () => void }]) => {
      seen.push(rest[2])
      if (seen.length === 2) {
        rest[2].stop()
      }
      return sum + value
    }
    expect(await reduceAsync([1, 1, 1, 1], stopAtSecond, 0)).toBe(2)
    expect(seen).toHaveLength(2)
    expect(seen[0]).toBe(seen[1])
  })

  it('should take a number key as its string, with its value', async () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = await reduceAsync(
      numbered,
      async (text, value, key) => {
        expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
        return `${text}${key}${value}`
      },
      ''
    )
    expect(result).toBe('1one2two')
    expectTypeOf(result).toEqualTypeOf<string>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(reduceAsync(numbers, sum)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(numbers, sumLater)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(numbers, join, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(numbers, joinLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(readonlyNumbers, sumLater)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(readonlyNumbers, join, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync([1, 2, 3] as const, pick)).toEqualTypeOf<Promise<1 | 2 | 3>>()
        expectTypeOf(reduceAsync([1, 2, 3] as const, join, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(scores, sumLater)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(scores, join, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(readonlyScores, sum)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(readonlyScores, joinLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(subScores, sum)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(subScores, join, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(numberSet, sumLater)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(numberSet, join, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(readonlySet, sum)).toEqualTypeOf<Promise<number>>()
        expectTypeOf(reduceAsync(readonlySet, joinLater, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(record, either)).toEqualTypeOf<Promise<number | string>>()
        expectTypeOf(reduceAsync(record, joinEither, '')).toEqualTypeOf<Promise<string>>()
        expectTypeOf(reduceAsync(user, either)).toEqualTypeOf<Promise<number | string>>()
        expectTypeOf(reduceAsync(user, joinEither, '')).toEqualTypeOf<Promise<string>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void reduceAsync(
          mixed,
          (accumulator, value, index, array, ctx) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(index).toEqualTypeOf<number>()
            expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            return accumulator
          },
          0
        )
        void reduceAsync(mixed, (accumulator, value, index, array, ctx) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return accumulator
        })
        void reduceAsync(
          mixedMap,
          (accumulator, value, key, container, ctx) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(key).toEqualTypeOf<string>()
            expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            return accumulator
          },
          0
        )
        void reduceAsync(mixedMap, (accumulator, value, key, container, ctx) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return accumulator
        })
        void reduceAsync(
          mixedSet,
          (accumulator, value, key, container, ctx) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(key).toEqualTypeOf<number | string>()
            expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            return accumulator
          },
          0
        )
        void reduceAsync(mixedSet, (accumulator, value, key, container, ctx) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return accumulator
        })
        void reduceAsync(
          record,
          (accumulator, value, key, container, ctx) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
            expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
            expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
            return accumulator
          },
          0
        )
        void reduceAsync(record, (accumulator, value, key, container, ctx) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return accumulator
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(reduceAsync(anything, sum)).toEqualTypeOf<Promise<any>>()
        expectTypeOf(
          reduceAsync(
            anything,
            (texts: string[], value) => {
              expectTypeOf(value).toBeAny()
              return [...texts, String(value)]
            },
            []
          )
        ).toEqualTypeOf<Promise<string[]>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void reduceAsync(iterable, sum)
        // @ts-expect-error a generator has its own function
        void reduceAsync(generate(), sum)
        // @ts-expect-error a Promise is to be awaited first
        void reduceAsync(later, sum)
        // @ts-expect-error an AsyncIterable is no plain object
        void reduceAsync(stream, sum)
        // @ts-expect-error a string has its own function
        void reduceAsync('ab', sum)
        // @ts-expect-error a typed array has its own function
        void reduceAsync(new Uint8Array(2), sum)
        // @ts-expect-error the reducer gives a string, not a number
        void reduceAsync(numbers, giveText)
        // @ts-expect-error it takes no options
        void reduceAsync(numbers, sum, 0, { concurrency: 2 })
      })
    })

    it('should carry the type of its form', () => {
      typeOnly(() => {
        expectTypeOf(reduceAsync.iterable).toEqualTypeOf<typeof reduceIterableAsync>()
      })
    })
  })
})
