import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterAsync } from '../src/filterAsync'
import { filterIterableAsync } from '../src/core/filterIterableAsync'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

interface User {
  name: string
  age: number
}
class Ages extends Map<string, number> {}

declare const numbers: number[]
declare const readonlyNumbers: readonly number[]
declare const mixed: (number | string)[]
declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number | string>
declare const readonlySet: ReadonlySet<number>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const names: Record<number, string>
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>
declare const giveText: () => string

function* generate() {
  yield 1
}

describe(filterAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterAsync([1, 2, 3], async (value) => {
            return value > 1
          }),
          [2, 3],
          'an array'
        )
        assert.deepStrictEqual(
          await filterAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (value) => {
              return value > 1
            }
          ),
          new Map([['b', 2]]),
          'a Map'
        )
        assert.deepStrictEqual(
          await filterAsync(new Set([1, 2, 3]), async (value) => {
            return value > 1
          }),
          new Set([2, 3]),
          'a Set'
        )
        assert.deepStrictEqual(
          await filterAsync({ a: 1, b: 2 }, async (value) => {
            return value > 1
          }),
          { b: 2 },
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const keepGreaterThanOne = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve((args[0] as number) > 1)
    }
    const stop = { stop: expect.any(Function) }

    const array = [1, 2, 3]
    const kept = await filterAsync(array, keepGreaterThanOne)
    expect(Array.isArray(kept)).toBe(true)
    expect(kept).toEqual([2, 3])
    expect(array).toEqual([1, 2, 3])
    expect(calls).toEqual([
      [1, 0, array, stop],
      [2, 1, array, stop],
      [3, 2, array, stop],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const keptMap = await filterAsync(map, keepGreaterThanOne)
    expect(keptMap).toBeInstanceOf(Map)
    expect([...keptMap]).toEqual([['b', 2]])
    expect(calls).toEqual([
      [1, 'a', map, stop],
      [2, 'b', map, stop],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    const keptSet = await filterAsync(set, keepGreaterThanOne)
    expect(keptSet).toBeInstanceOf(Set)
    expect([...keptSet]).toEqual([2])
    expect(calls).toEqual([
      [1, 1, set, stop],
      [2, 2, set, stop],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const keptObject = await filterAsync(object, keepGreaterThanOne)
    expect(keptObject).toEqual({ b: 2 })
    expect(Object.getPrototypeOf(keptObject)).toBe(Object.prototype)
    expect(calls).toEqual([
      [1, 'a', object, stop],
      [2, 'b', object, stop],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const ok = () => {
      return true
    }
    const options = { concurrency: 0 }
    await expect(filterAsync([1], ok, options)).rejects.toThrow(RangeError)
    await expect(filterAsync(new Map([['a', 1]]), ok, options)).rejects.toThrow(RangeError)
    await expect(filterAsync(new Set([1]), ok, options)).rejects.toThrow(RangeError)
    await expect(filterAsync({ a: 1 }, ok, options)).rejects.toThrow(RangeError)
  })

  it('should keep what an array held at the call, whatever changes in it meanwhile', async () => {
    for (const options of [undefined, { concurrency: 1 }]) {
      const array = [1, 2, 3, 4]
      const isEven = async (value: number) => {
        return value % 2 === 0
      }
      const result = filterAsync(array, isEven, options)
      array.shift()
      array.push(6)
      expect(await result).toEqual([2, 4])
    }
  })

  it('should give a plain array for a subclass of Array, handing over the one given', async () => {
    class Rows extends Array<number> {}
    const rows = Rows.from([1, 2])
    const arrays: unknown[] = []
    const result = await filterAsync(rows, (_value, _index, array) => {
      arrays.push(array)
      return true
    })
    expect(result).toEqual([1, 2])
    expect(result).not.toBeInstanceOf(Rows)
    expect(arrays[0]).toBe(rows)
  })

  it('should leave a hole out, calling no predicate for it', async () => {
    const sparse: number[] = []
    sparse[1] = 1
    const indices: number[] = []
    const result = await filterAsync(sparse, (_value, index) => {
      indices.push(index)
      return true
    })
    expect(result).toEqual([1])
    expect(indices).toEqual([1])
  })

  it('should stop nothing when stop comes after an await and there is no concurrency', async () => {
    const stopLate = async (_value: number, _index: number, _array: unknown, ctx: { stop: () => void }) => {
      await Promise.resolve()
      ctx.stop()
      return true
    }
    expect(await filterAsync([1, 2, 3], stopLate)).toEqual([1, 2, 3])
    expect(await filterAsync([1, 2, 3], stopLate, { concurrency: 1 })).toEqual([1])
  })

  it('should carry its form for other iterables', () => {
    expect(filterAsync.iterable).toBe(filterIterableAsync)
  })

  it('should keep an own __proto__ key of an object as an own key', async () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = await filterAsync(object, async () => {
      return true
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should take a number key as its string, with its value', async () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = await filterAsync(numbered, async (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.endsWith('o')
    })
    expect(result).toEqual({ 2: 'two' })
    expectTypeOf(result).toEqualTypeOf<{ 1?: string; 2?: string }>()
  })

  it('should give a record for a record, with no undefined in its values', async () => {
    const counts: Record<string, number> = { a: 1, b: 2 }
    const result: Record<string, number> = await filterAsync(counts, (value) => {
      return value !== 1
    })
    expect(result).toEqual({ b: 2 })
    expectTypeOf(
      await filterAsync(counts, (value) => {
        return value !== 1
      })
    ).toEqualTypeOf<Record<string, number>>()
    const withKnownKey: { a: number; [key: string]: number } = { a: 1 }
    const kept = await filterAsync(withKnownKey, (value) => {
      return value !== 1
    })
    expect(kept.a).toBeUndefined()
    expectTypeOf(kept.a).toEqualTypeOf<number | undefined>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(filterAsync(numbers, keep)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(filterAsync(readonlyNumbers, keepLater)).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(filterAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<(1 | 2 | 3)[]>>()
        expectTypeOf(filterAsync(map, keep)).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(filterAsync(readonlyMap, keep)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(filterAsync(ages, keep)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(filterAsync(set, keep)).toEqualTypeOf<Promise<Set<number | string>>>()
        expectTypeOf(filterAsync(readonlySet, keep)).toEqualTypeOf<Promise<Set<number>>>()
        expectTypeOf(filterAsync(record, keep)).toEqualTypeOf<Promise<Partial<{ a: number; b: string }>>>()
        expectTypeOf(filterAsync(user, keep)).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterAsync(numbers, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number[]>>()
        expectTypeOf(filterAsync(map, keep, {})).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(filterAsync(set, keep, { concurrency: 1 })).toEqualTypeOf<Promise<Set<number | string>>>()
        expectTypeOf(filterAsync(record, keep, { concurrency: 1 })).toEqualTypeOf<
          Promise<Partial<{ a: number; b: string }>>
        >()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void filterAsync(mixed, (value, index, array, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return true
        })
        void filterAsync(map, (value, key, container, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return true
        })
        void filterAsync(set, (value, key, container, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return true
        })
        void filterAsync(record, (value, key, container, ctx) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return true
        })
      })
    })

    it('should give a record of number keys for one', () => {
      typeOnly(() => {
        expectTypeOf(filterAsync(names, keep)).toEqualTypeOf<Promise<Record<number, string>>>()
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(filterAsync(anything, keep)).toEqualTypeOf<Promise<any>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void filterAsync(iterable, keep)
        // @ts-expect-error a generator has its own function
        void filterAsync(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        void filterAsync(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        void filterAsync(stream, keep)
        // @ts-expect-error a string has its own function
        void filterAsync('ab', keep)
        // @ts-expect-error a typed array has its own function
        void filterAsync(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        void filterAsync(mixed, giveText)
        // @ts-expect-error concurrency is a number
        void filterAsync(numbers, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        void filterAsync(numbers, keep, { limit: 2 })
      })
    })

    it('should carry the type of its form', () => {
      typeOnly(() => {
        expectTypeOf(filterAsync.iterable).toEqualTypeOf<typeof filterIterableAsync>()
      })
    })
  })
})
