import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduce } from '../src/reduce'
import { reduceAsyncIterable } from '../src/core/reduceAsyncIterable'
import { reduceIterable } from '../src/core/reduceIterable'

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

function* generate() {
  yield 1
}

describe(reduce.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduce([1, 2, 3], (total, value) => {
          return total + value
        }),
        6,
        'an array'
      )
      assert.strictEqual(
        reduce(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (text, value, key) => {
            return text + key + value
          },
          ''
        ),
        'a1b2',
        'a Map'
      )
      assert.strictEqual(
        reduce(new Set([1, 2, 3]), (total, value) => {
          return total + value
        }),
        6,
        'a Set'
      )
      assert.strictEqual(
        reduce(
          { a: 1, b: 2 },
          (text, value, key) => {
            return text + key + value
          },
          ''
        ),
        'a1b2',
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const add = (...args: unknown[]) => {
      calls.push(args)
      return (args[0] as number) + (args[1] as number)
    }

    const array = [1, 2, 3]
    expect(reduce(array, add, 10)).toBe(16)
    expect(calls).toEqual([
      [10, 1, 0, array],
      [11, 2, 1, array],
      [13, 3, 2, array],
    ])
    expect(calls[0]?.[3]).toBe(array)
    expect(array).toEqual([1, 2, 3])

    calls.length = 0
    expect(reduce(array, add)).toBe(6)
    expect(calls).toEqual([
      [1, 2, 1, array],
      [3, 3, 2, array],
    ])
    expect(calls[0]?.[3]).toBe(array)
    expect(array).toEqual([1, 2, 3])
    expect(() => {
      return reduce([] as number[], add)
    }).toThrow(TypeError)
    expect(reduce([] as number[], add, 7)).toBe(7)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect(reduce(map, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 1, 'a', map],
      [11, 2, 'b', map],
    ])
    expect(calls[0]?.[3]).toBe(map)

    calls.length = 0
    expect(reduce(map, add)).toBe(3)
    expect(calls).toEqual([[1, 2, 'b', map]])

    calls.length = 0
    const set = new Set([1, 2])
    expect(reduce(set, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 1, 1, set],
      [11, 2, 2, set],
    ])
    expect(calls[0]?.[3]).toBe(set)

    calls.length = 0
    expect(reduce(set, add)).toBe(3)
    expect(calls).toEqual([[1, 2, 2, set]])

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(reduce(object, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 1, 'a', object],
      [11, 2, 'b', object],
    ])
    expect(calls[0]?.[3]).toBe(object)

    calls.length = 0
    expect(reduce(object, add as typeof sum)).toBe(3)
    expect(calls).toEqual([[1, 2, 'b', object]])
  })

  it('should carry its forms for other iterables', () => {
    expect(reduce.iterable).toBe(reduceIterable)
    expect(reduce.asyncIterable).toBe(reduceAsyncIterable)
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = reduce(
      numbered,
      (text, value, key) => {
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
        expectTypeOf(reduce(numbers, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduce(numbers, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(readonlyNumbers, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduce(readonlyNumbers, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce([1, 2, 3] as const, pick)).toEqualTypeOf<1 | 2 | 3>()
        expectTypeOf(reduce([1, 2, 3] as const, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(scores, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduce(scores, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(readonlyScores, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduce(readonlyScores, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(subScores, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduce(subScores, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(numberSet, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduce(numberSet, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(readonlySet, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduce(readonlySet, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(record, either)).toEqualTypeOf<number | string>()
        expectTypeOf(reduce(record, joinEither, '')).toEqualTypeOf<string>()
        expectTypeOf(reduce(user, either)).toEqualTypeOf<number | string>()
        expectTypeOf(reduce(user, joinEither, '')).toEqualTypeOf<string>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduce(
          mixed,
          (accumulator, value, index, array) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(index).toEqualTypeOf<number>()
            expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
            return accumulator
          },
          0
        )
        reduce(mixed, (accumulator, value, index, array) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return accumulator
        })
        reduce(
          mixedMap,
          (accumulator, value, key, container) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(key).toEqualTypeOf<string>()
            expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
            return accumulator
          },
          0
        )
        reduce(mixedMap, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return accumulator
        })
        reduce(
          mixedSet,
          (accumulator, value, key, container) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(key).toEqualTypeOf<number | string>()
            expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
            return accumulator
          },
          0
        )
        reduce(mixedSet, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return accumulator
        })
        reduce(
          record,
          (accumulator, value, key, container) => {
            expectTypeOf(accumulator).toEqualTypeOf<number>()
            expectTypeOf(value).toEqualTypeOf<number | string>()
            expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
            expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
            return accumulator
          },
          0
        )
        reduce(record, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return accumulator
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(reduce(anything, sum)).toBeAny()
        expectTypeOf(
          reduce(
            anything,
            (texts: string[], value) => {
              expectTypeOf(value).toBeAny()
              return [...texts, String(value)]
            },
            []
          )
        ).toEqualTypeOf<string[]>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        reduce(iterable, sum)
        // @ts-expect-error a generator has its own function
        reduce(generate(), sum)
        // @ts-expect-error a Promise is to be awaited first
        reduce(later, sum)
        // @ts-expect-error an AsyncIterable is no plain object
        reduce(stream, sum)
        // @ts-expect-error a string has its own function
        reduce('ab', sum)
        // @ts-expect-error a typed array has its own function
        reduce(new Uint8Array(2), sum)
        // @ts-expect-error the reducer gives a value, not a Promise
        reduce(numbers, sumLater)
        // @ts-expect-error a sync form takes no options
        reduce(numbers, sum, 0, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(reduce.iterable).toEqualTypeOf<typeof reduceIterable>()
        expectTypeOf(reduce.asyncIterable).toEqualTypeOf<typeof reduceAsyncIterable>()
      })
    })
  })
})
