import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { flatMapAsync } from '../src/flatMapAsync'
import { flatMapIterableAsync } from '../src/core/flatMapIterableAsync'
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
declare const swapLater: (value: number, key: string) => Promise<[number, string][]>
declare const giveNumber: (value: number) => number

function* generate() {
  yield 1
}

describe(flatMapAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await flatMapAsync([1, 2], async (value) => {
            return [value, value * 10]
          }),
          [1, 10, 2, 20],
          'an array'
        )
        assert.deepStrictEqual(
          await flatMapAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (value, key) => {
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
          await flatMapAsync(new Set([1, 2]), async (value) => {
            return [value, value * 10]
          }),
          new Set([1, 10, 2, 20]),
          'a Set'
        )
        assert.deepStrictEqual(
          await flatMapAsync({ a: 1, b: 2 }, async (value, key) => {
            return [[key + key, value * 2]] as const
          }),
          { aa: 2, bb: 4 },
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []

    const array = [1, 2, 3]
    const flat = await flatMapAsync(array, (...args: unknown[]) => {
      calls.push(args)
      const value = args[0] as number
      if (value === 1) {
        return Promise.resolve(new Set([1, 10]))
      }
      if (value === 2) {
        return Promise.resolve(
          (function* () {
            yield 2
            yield 20
          })()
        )
      }
      return Promise.resolve([3, 30])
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
    const swapped = await flatMapAsync(map, (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve([[args[0] as number, args[1] as string]] as const)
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
    const flatSet = await flatMapAsync(set, (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve([args[0] as number, (args[0] as number) * 10])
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
    const flatObject = await flatMapAsync(object, (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve([[args[1] as string, args[0] as number]] as const)
    })
    expect(flatObject).toEqual({ a: 1, b: 2 })
    expect(Object.getPrototypeOf(flatObject)).toBe(Object.prototype)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const options = { concurrency: 0 }
    const values = () => {
      return [1]
    }
    const pairs = () => {
      return [['a', 1]] as const
    }
    await expect(flatMapAsync([1], values, options)).rejects.toThrow(RangeError)
    await expect(flatMapAsync(new Map([['a', 1]]), pairs, options)).rejects.toThrow(RangeError)
    await expect(flatMapAsync(new Set([1]), values, options)).rejects.toThrow(RangeError)
    await expect(flatMapAsync({ a: 1 }, pairs, options)).rejects.toThrow(RangeError)
  })

  it('should take a string that the mapper gives as one value', async () => {
    const same = async (word: string) => {
      return word
    }
    const flat = await flatMapAsync(['ab', 'c'], same)
    expect(flat).toEqual(['ab', 'c'])
    expectTypeOf(flat).toEqualTypeOf<string[]>()
    expect(await flatMapAsync(new Set(['ab']), same)).toEqual(new Set(['ab']))
  })

  it('should give what an array held at the call, whatever changes in it meanwhile', async () => {
    const array = [1, 2, 3]
    const result = flatMapAsync(
      array,
      async (value) => {
        return [value, value]
      },
      { concurrency: 1 }
    )
    array.shift()
    array.push(4)
    expect(await result).toEqual([1, 1, 2, 2, 3, 3])
  })

  it('should start no mapper after one that throws synchronously', async () => {
    const seen: number[] = []
    const refuse = (value: number): [string, number][] => {
      seen.push(value)
      throw new Error('refused')
    }
    await expect(flatMapAsync([1, 2], refuse)).rejects.toThrow('refused')
    await expect(flatMapAsync({ a: 1, b: 2 }, refuse)).rejects.toThrow('refused')
    expect(seen).toEqual([1, 1])
  })

  it('should carry its form for other iterables', () => {
    expect(flatMapAsync.iterable).toBe(flatMapIterableAsync)
  })

  it('should keep an own __proto__ key of an object as an own key', async () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = await flatMapAsync(object, async (value, key) => {
      return [[key, value]]
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should give all pairs of a Map and an object, a later key over an earlier one in its place', async () => {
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
    expect([...(await flatMapAsync(map, toPairs))]).toEqual(expected)
    expect(Object.entries(await flatMapAsync({ a: 1, b: 2 }, toPairs))).toEqual(expected)
  })

  it('should give no pair for an entry that the mapper gives none for', async () => {
    const result = await flatMapAsync({ a: 1, b: 2 }, (value, key) => {
      return value > 1 ? [[key, value]] : []
    })
    expect(result).toEqual({ b: 2 })
  })

  it('should make values of a Set that are the same a single one', async () => {
    const result = await flatMapAsync(new Set([1, 2]), (value) => {
      return [value, value + 1]
    })
    expect([...result]).toEqual([1, 2, 3])
  })

  it('should take a number key as its string, with its value', async () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = await flatMapAsync(numbered, async (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return [[value, key]]
    })
    expect(result).toEqual({ one: '1', two: '2' })
    expectTypeOf(result).toEqualTypeOf<Record<string, '1' | '2'>>()
  })

  it('should not say that each key the mapper may give for an object is there', async () => {
    const result = await flatMapAsync({ a: 1, b: 2 }, async (value, key) => {
      return value > 1 ? [[key, value]] : []
    })
    expect(result).toEqual({ b: 2 })
    expect(result.a).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ a?: number; b?: number }>()
  })

  it('should take a mapper that gives a promise of a list or a plain list, of different types', async () => {
    const mapper = (value: number) => {
      return value > 1 ? Promise.resolve([`${value}`]) : [value]
    }
    const pairMapper = (value: number, key: string) => {
      return value > 1 ? Promise.resolve([[key, String(value)] as const]) : [['first', value] as const]
    }
    const flat = await flatMapAsync([1, 2], mapper)
    expect(flat).toEqual([1, '2'])
    expectTypeOf(flat).toEqualTypeOf<(string | number)[]>()
    const flatSet = await flatMapAsync(new Set([1, 2]), mapper)
    expect(flatSet).toEqual(new Set([1, '2']))
    expectTypeOf(flatSet).toEqualTypeOf<Set<string | number>>()
    const flatMap = await flatMapAsync(new Map([['a', 2]]), pairMapper)
    expect(flatMap).toEqual(new Map([['a', '2']]))
    expectTypeOf(flatMap).toEqualTypeOf<Map<string, string | number>>()
    const flatObject = await flatMapAsync({ a: 1 }, (value, key) => {
      return value > 1 ? Promise.resolve([[key, String(value)] as const]) : [['first', value] as const]
    })
    expect(flatObject).toEqual({ first: 1 })
    expectTypeOf(flatObject).toEqualTypeOf<{ a?: string; first?: number }>()
    const flatIterable = await Array.fromAsync(flatMapAsync.iterable([1, 2], mapper))
    expect(flatIterable).toEqual([1, '2'])
    expectTypeOf(flatIterable).toEqualTypeOf<(string | number)[]>()
  })

  it('should take an async mapper that gives lists of different types', async () => {
    const flat = await flatMapAsync([1, 2], async (value) => {
      return value > 1 ? [`${value}`] : [value]
    })
    expect(flat).toEqual([1, '2'])
    expectTypeOf(flat).toEqualTypeOf<(string | number)[]>()
  })

  it('should give the lists of a mapper in a generic function', async () => {
    const all = async <T, R>(values: readonly T[], load: (value: T) => Promise<R[]>): Promise<R[]> => {
      return await flatMapAsync(values, load)
    }
    const result = await all([1, 2], async (value) => {
      return [`${value}`]
    })
    expect(result).toEqual(['1', '2'])
    expectTypeOf(result).toEqualTypeOf<string[]>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(flatMapAsync(numbers, twice)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(flatMapAsync(numbers, twiceLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(flatMapAsync(readonlyNumbers, toSet)).toEqualTypeOf<Promise<string[]>>()
        expectTypeOf(flatMapAsync([1, 2, 3] as const, toGenerator)).toEqualTypeOf<Promise<boolean[]>>()
        expectTypeOf(flatMapAsync(scores, swap)).toEqualTypeOf<Promise<Map<number, string>>>()
        expectTypeOf(flatMapAsync(scores, swapLater)).toEqualTypeOf<Promise<Map<number, string>>>()
        expectTypeOf(flatMapAsync(readonlyScores, swap)).toEqualTypeOf<Promise<Map<number, string>>>()
        expectTypeOf(flatMapAsync(subScores, swap)).toEqualTypeOf<Promise<Map<number, string>>>()
        expectTypeOf(flatMapAsync(numberSet, twice)).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(flatMapAsync(numberSet, twiceLater)).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(flatMapAsync(readonlySet, toSet)).toEqualTypeOf<Promise<Set<string>>>()
        expectTypeOf(flatMapAsync(record, toPairs)).toEqualTypeOf<Promise<{ x?: boolean }>>()
        expectTypeOf(flatMapAsync(user, toPairs)).toEqualTypeOf<Promise<{ x?: boolean }>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(flatMapAsync(numbers, twice, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(flatMapAsync(scores, swap, {})).toEqualTypeOf<Promise<Map<number, string>>>()
        expectTypeOf(flatMapAsync(numberSet, twice, { concurrency: 1 })).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(flatMapAsync(record, toPairs, { concurrency: 1 })).toEqualTypeOf<Promise<{ x?: boolean }>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void flatMapAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return [value]
        })
        void flatMapAsync(mixedMap, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return [[key, value]] as const
        })
        void flatMapAsync(mixedSet, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return [value]
        })
        void flatMapAsync(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return [[key, value]] as const
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(flatMapAsync(anything, toPairs)).toEqualTypeOf<Promise<any>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void flatMapAsync(iterable, twice)
        // @ts-expect-error a generator has its own function
        void flatMapAsync(generate(), twice)
        // @ts-expect-error a Promise is to be awaited first
        void flatMapAsync(later, twice)
        // @ts-expect-error an AsyncIterable is no plain object
        void flatMapAsync(stream, twice)
        // @ts-expect-error a string has its own function
        void flatMapAsync('ab', twice)
        // @ts-expect-error a typed array has its own function
        void flatMapAsync(new Uint8Array(2), twice)
        // @ts-expect-error the mapper gives an Iterable, not a number
        void flatMapAsync(numbers, giveNumber)
        // @ts-expect-error the mapper of a Map gives pairs
        void flatMapAsync(scores, twice)
        // @ts-expect-error concurrency is a number
        void flatMapAsync(numbers, twice, { concurrency: '2' })
        // @ts-expect-error no such option
        void flatMapAsync(numbers, twice, { limit: 2 })
      })
    })

    it('should carry the type of its form', () => {
      typeOnly(() => {
        expectTypeOf(flatMapAsync.iterable).toEqualTypeOf<typeof flatMapIterableAsync>()
      })
    })
  })
})
