import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { reduceRight } from '../src/reduceRight'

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

describe(reduceRight.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        reduceRight([1, 2, 3], (total, value) => {
          return total + value
        }),
        6,
        'an array'
      )
      assert.strictEqual(
        reduceRight(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (text, value, key) => {
            return text + key + value
          },
          ''
        ),
        'b2a1',
        'a Map'
      )
      assert.strictEqual(
        reduceRight(new Set([1, 2, 3]), (total, value) => {
          return total + value
        }),
        6,
        'a Set'
      )
      assert.strictEqual(
        reduceRight(
          { a: 1, b: 2 },
          (text, value, key) => {
            return text + key + value
          },
          ''
        ),
        'b2a1',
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
    expect(reduceRight(array, add, 10)).toBe(16)
    expect(calls).toEqual([
      [10, 3, 2, array],
      [13, 2, 1, array],
      [15, 1, 0, array],
    ])
    expect(calls[0]?.[3]).toBe(array)
    expect(array).toEqual([1, 2, 3])

    calls.length = 0
    expect(reduceRight(array, add)).toBe(6)
    expect(calls).toEqual([
      [3, 2, 1, array],
      [5, 1, 0, array],
    ])
    expect(calls[0]?.[3]).toBe(array)
    expect(array).toEqual([1, 2, 3])
    expect(() => {
      return reduceRight([] as number[], add)
    }).toThrow(TypeError)
    expect(reduceRight([] as number[], add, 7)).toBe(7)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect(reduceRight(map, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 2, 'b', map],
      [12, 1, 'a', map],
    ])
    expect(calls[0]?.[3]).toBe(map)

    calls.length = 0
    expect(reduceRight(map, add)).toBe(3)
    expect(calls).toEqual([[2, 1, 'a', map]])

    calls.length = 0
    const set = new Set([1, 2])
    expect(reduceRight(set, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 2, 2, set],
      [12, 1, 1, set],
    ])
    expect(calls[0]?.[3]).toBe(set)

    calls.length = 0
    expect(reduceRight(set, add)).toBe(3)
    expect(calls).toEqual([[2, 1, 1, set]])

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(reduceRight(object, add, 10)).toBe(13)
    expect(calls).toEqual([
      [10, 2, 'b', object],
      [12, 1, 'a', object],
    ])
    expect(calls[0]?.[3]).toBe(object)

    calls.length = 0
    expect(reduceRight(object, add as typeof sum)).toBe(3)
    expect(calls).toEqual([[2, 1, 'a', object]])
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = reduceRight(
      numbered,
      (text, value, key) => {
        expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
        return `${text}${key}${value}`
      },
      ''
    )
    expect(result).toBe('2two1one')
    expectTypeOf(result).toEqualTypeOf<string>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(reduceRight(numbers, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduceRight(numbers, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(readonlyNumbers, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduceRight(readonlyNumbers, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight([1, 2, 3] as const, pick)).toEqualTypeOf<1 | 2 | 3>()
        expectTypeOf(reduceRight([1, 2, 3] as const, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(scores, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduceRight(scores, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(readonlyScores, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduceRight(readonlyScores, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(subScores, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduceRight(subScores, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(numberSet, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduceRight(numberSet, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(readonlySet, sum)).toEqualTypeOf<number>()
        expectTypeOf(reduceRight(readonlySet, join, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(record, either)).toEqualTypeOf<number | string>()
        expectTypeOf(reduceRight(record, joinEither, '')).toEqualTypeOf<string>()
        expectTypeOf(reduceRight(user, either)).toEqualTypeOf<number | string>()
        expectTypeOf(reduceRight(user, joinEither, '')).toEqualTypeOf<string>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRight(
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
        reduceRight(mixed, (accumulator, value, index, array) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return accumulator
        })
        reduceRight(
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
        reduceRight(mixedMap, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return accumulator
        })
        reduceRight(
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
        reduceRight(mixedSet, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number | string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return accumulator
        })
        reduceRight(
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
        reduceRight(record, (accumulator, value, key, container) => {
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
        expectTypeOf(reduceRight(anything, sum)).toBeAny()
        expectTypeOf(
          reduceRight(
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
        reduceRight(iterable, sum)
        // @ts-expect-error a generator has its own function
        reduceRight(generate(), sum)
        // @ts-expect-error a Promise is to be awaited first
        reduceRight(later, sum)
        // @ts-expect-error an AsyncIterable is no plain object
        reduceRight(stream, sum)
        // @ts-expect-error a string has its own function
        reduceRight('ab', sum)
        // @ts-expect-error a typed array has its own function
        reduceRight(new Uint8Array(2), sum)
        // @ts-expect-error the reducer gives a value, not a Promise
        reduceRight(numbers, sumLater)
        // @ts-expect-error a sync form takes no options
        reduceRight(numbers, sum, 0, { concurrency: 2 })
      })
    })
  })
})
