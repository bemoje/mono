import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMap } from '../src/flatMap'
import { flatMapAsyncIterable } from '../src/core/flatMapAsyncIterable'
import { flatMapIterable } from '../src/core/flatMapIterable'
import { it } from 'vitest'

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
declare const twice: (value: number) => number[]
declare const toSet: (value: number) => Set<string>
declare const toGenerator: (value: number) => Generator<boolean>
declare const swap: (value: number, key: string) => [number, string][]
declare const toPairs: (value: number | string) => ['x', boolean][]
declare const twiceLater: (value: number) => Promise<number[]>

function* generate() {
  yield 1
}

describe(flatMap.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        flatMap([1, 2], (value) => {
          return [value, value * 10]
        }),
        [1, 10, 2, 20],
        'an array'
      )
      assert.deepStrictEqual(
        flatMap(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value, key) => {
            return [[key + key, value * 2]] as const
          }
        ),
        new Map([
          ['aa', 2],
          ['bb', 4],
        ]),
        'a Map'
      )
      assert.deepStrictEqual(
        flatMap(new Set([1, 2]), (value) => {
          return [value, value * 10]
        }),
        new Set([1, 10, 2, 20]),
        'a Set'
      )
      assert.deepStrictEqual(
        flatMap({ a: 1, b: 2 }, (value, key) => {
          return [[key + key, value * 2]] as const
        }),
        { aa: 2, bb: 4 },
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []

    const array = [1, 2, 3]
    const flat = flatMap(array, (...args: unknown[]) => {
      calls.push(args)
      const value = args[0] as number
      if (value === 1) {
        return new Set([1, 10])
      }
      if (value === 2) {
        return (function* () {
          yield 2
          yield 20
        })()
      }
      return [3, 30]
    })
    expect(Array.isArray(flat)).toBe(true)
    expect(flat).toEqual([1, 10, 2, 20, 3, 30])
    expect(array).toEqual([1, 2, 3])
    expect(calls).toEqual([
      [1, 0, array],
      [2, 1, array],
      [3, 2, array],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const swapped = flatMap(map, (...args: unknown[]) => {
      calls.push(args)
      return [[args[0] as number, args[1] as string]] as const
    })
    expect(swapped).toBeInstanceOf(Map)
    expect([...swapped]).toEqual([
      [1, 'a'],
      [2, 'b'],
    ])
    expect(calls).toEqual([
      [1, 'a', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    const flatSet = flatMap(set, (...args: unknown[]) => {
      calls.push(args)
      return [args[0] as number, (args[0] as number) * 10]
    })
    expect(flatSet).toBeInstanceOf(Set)
    expect([...flatSet]).toEqual([1, 10, 2, 20])
    expect(calls).toEqual([
      [1, 1, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const flatObject = flatMap(object, (...args: unknown[]) => {
      calls.push(args)
      return [[args[1] as string, args[0] as number]] as const
    })
    expect(flatObject).toEqual({ a: 1, b: 2 })
    expect(Object.getPrototypeOf(flatObject)).toBe(Object.prototype)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should skip a hole in an array the mapper gives, as the native flatMap does', () => {
    const group: number[] = []
    group[1] = 1
    const toGroup = () => {
      return group
    }
    expect(flatMap([0], toGroup)).toEqual([1])
    expect(flatMap([0], toGroup)).toEqual([0].flatMap(toGroup))
  })

  it('should take a string that the mapper gives as one value, as the native flatMap does', () => {
    const same = (word: string) => {
      return word
    }
    const flat = flatMap(['ab', 'c'], same)
    expect(flat).toEqual(['ab', 'c'].flatMap(same))
    expectTypeOf(flat).toEqualTypeOf<string[]>()
    const flatSet = flatMap(new Set(['ab', 'c']), same)
    expect(flatSet).toEqual(new Set(['ab', 'c']))
    expectTypeOf(flatSet).toEqualTypeOf<Set<string>>()
    const wordOrWords = flatMap(['ab', 'c d'], (text) => {
      return text.includes(' ') ? text.split(' ') : text
    })
    expect(wordOrWords).toEqual(['ab', 'c', 'd'])
  })

  it('should carry its forms for other iterables', () => {
    expect(flatMap.iterable).toBe(flatMapIterable)
    expect(flatMap.asyncIterable).toBe(flatMapAsyncIterable)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = flatMap(object, (value, key) => {
      return [[key, value]]
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should give all pairs of a Map and an object, a later key over an earlier one in its place', () => {
    const toPairs = (value: number, key: string): [string, number][] => {
      return [
        ['x', value],
        [`${key}!`, value],
      ]
    }
    const expected = [
      ['x', 2],
      ['a!', 1],
      ['b!', 2],
    ]
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect([...flatMap(map, toPairs)]).toEqual(expected)
    expect(Object.entries(flatMap({ a: 1, b: 2 }, toPairs))).toEqual(expected)
  })

  it('should give no pair for an entry that the mapper gives none for', () => {
    const result = flatMap({ a: 1, b: 2 }, (value, key) => {
      return value > 1 ? [[key, value]] : []
    })
    expect(result).toEqual({ b: 2 })
  })

  it('should make values of a Set that are the same a single one', () => {
    const result = flatMap(new Set([1, 2]), (value) => {
      return [value, value + 1]
    })
    expect([...result]).toEqual([1, 2, 3])
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = flatMap(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return [[value, key]]
    })
    expect(result).toEqual({ one: '1', two: '2' })
    expectTypeOf(result).toEqualTypeOf<Record<string, '1' | '2'>>()
  })

  it('should not say that each key the mapper may give for an object is there', () => {
    const result = flatMap({ a: 1, b: 2 }, (value, key) => {
      return value > 1 ? [[key, value]] : []
    })
    expect(result).toEqual({ b: 2 })
    expect(result.a).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ a?: number; b?: number }>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(flatMap(numbers, twice)).toEqualTypeOf<number[]>()
        expectTypeOf(flatMap(readonlyNumbers, toSet)).toEqualTypeOf<string[]>()
        expectTypeOf(flatMap([1, 2, 3] as const, toGenerator)).toEqualTypeOf<boolean[]>()
        expectTypeOf(flatMap(scores, swap)).toEqualTypeOf<Map<number, string>>()
        expectTypeOf(flatMap(readonlyScores, swap)).toEqualTypeOf<Map<number, string>>()
        expectTypeOf(flatMap(subScores, swap)).toEqualTypeOf<Map<number, string>>()
        expectTypeOf(flatMap(numberSet, twice)).toEqualTypeOf<Set<number>>()
        expectTypeOf(flatMap(readonlySet, toSet)).toEqualTypeOf<Set<string>>()
        expectTypeOf(flatMap(record, toPairs)).toEqualTypeOf<{ x?: boolean }>()
        expectTypeOf(flatMap(user, toPairs)).toEqualTypeOf<{ x?: boolean }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        flatMap(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return [value]
        })
        flatMap(mixedMap, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return [[key, value]] as const
        })
        flatMap(mixedSet, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return [value]
        })
        flatMap(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return [[key, value]] as const
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(flatMap(anything, toPairs)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        flatMap(iterable, twice)
        // @ts-expect-error a generator has its own function
        flatMap(generate(), twice)
        // @ts-expect-error a Promise is to be awaited first
        flatMap(later, twice)
        // @ts-expect-error an AsyncIterable is no plain object
        flatMap(stream, twice)
        // @ts-expect-error a string has its own function
        flatMap('ab', twice)
        // @ts-expect-error a typed array has its own function
        flatMap(new Uint8Array(2), twice)
        // @ts-expect-error the mapper gives an Iterable, not a Promise
        flatMap(numbers, twiceLater)
        // @ts-expect-error the mapper of a Map gives pairs
        flatMap(scores, twice)
        // @ts-expect-error a sync form takes no options
        flatMap(numbers, twice, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(flatMap.iterable).toEqualTypeOf<typeof flatMapIterable>()
        expectTypeOf(flatMap.asyncIterable).toEqualTypeOf<typeof flatMapAsyncIterable>()
      })
    })
  })
})
