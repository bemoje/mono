import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterKeysAsync } from '../src/filterKeysAsync'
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
declare const lookup: Map<string, number | string>
declare const readonlyLookup: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number>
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

describe(filterKeysAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.deepStrictEqual(
          await filterKeysAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (key) => {
              return key > 'a'
            }
          ),
          new Map([['b', 2]]),
          'a Map'
        )
        assert.deepStrictEqual(
          await filterKeysAsync({ a: 1, b: 2 }, async (key) => {
            return key > 'a'
          }),
          { b: 2 },
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const keepAfterA = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve((args[0] as string) > 'a')
    }
    const stop = { stop: expect.any(Function) }

    const lookupOfNumbers = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const keptMap = await filterKeysAsync(lookupOfNumbers, keepAfterA)
    expect(keptMap).toBeInstanceOf(Map)
    expect(keptMap).not.toBe(lookupOfNumbers)
    expect([...keptMap]).toEqual([['b', 2]])
    expect(lookupOfNumbers.size).toBe(2)
    expect(calls).toEqual([
      ['a', 1, lookupOfNumbers, stop],
      ['b', 2, lookupOfNumbers, stop],
    ])
    expect(calls[0]?.[2]).toBe(lookupOfNumbers)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const keptObject = await filterKeysAsync(object, keepAfterA)
    expect(keptObject).toEqual({ b: 2 })
    expect(Object.getPrototypeOf(keptObject)).toBe(Object.prototype)
    expect(object).toEqual({ a: 1, b: 2 })
    expect(calls).toEqual([
      ['a', 1, object, stop],
      ['b', 2, object, stop],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const ok = () => {
      return true
    }
    const options = { concurrency: 0 }
    await expect(filterKeysAsync(new Map([['a', 1]]), ok, options)).rejects.toThrow(RangeError)
    await expect(filterKeysAsync({ a: 1 }, ok, options)).rejects.toThrow(RangeError)
  })

  it('should refuse a collection it has no form for', async () => {
    const loose = filterKeysAsync as (collection: object, predicate: () => boolean) => Promise<unknown>
    await expect(
      loose([1], () => {
        return true
      })
    ).rejects.toThrow(TypeError)
    await expect(
      loose(new Set([1]), () => {
        return true
      })
    ).rejects.toThrow(TypeError)
  })

  it('should keep an own __proto__ key of an object as an own key', async () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = await filterKeysAsync(object, async () => {
      return true
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  it('should take a number key as its string, with its value', async () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = await filterKeysAsync(numbered, async (key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return key > '1'
    })
    expect(result).toEqual({ 2: 'two' })
    expectTypeOf(result).toEqualTypeOf<{ 1?: string; 2?: string }>()
  })

  it('should give a record for a record, with no undefined in its values', async () => {
    const counts: Record<string, number> = { a: 1, b: 2 }
    const result: Record<string, number> = await filterKeysAsync(counts, (key) => {
      return key !== 'a'
    })
    expect(result).toEqual({ b: 2 })
    expectTypeOf(
      await filterKeysAsync(counts, (key) => {
        return key !== 'a'
      })
    ).toEqualTypeOf<Record<string, number>>()
    const withKnownKey: { a: number; [key: string]: number } = { a: 1 }
    const kept = await filterKeysAsync(withKnownKey, (key) => {
      return key !== 'a'
    })
    expect(kept.a).toBeUndefined()
    expectTypeOf(kept.a).toEqualTypeOf<number | undefined>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(filterKeysAsync(lookup, keep)).toEqualTypeOf<Promise<Map<string, number | string>>>()
        expectTypeOf(filterKeysAsync(readonlyLookup, keepLater)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(filterKeysAsync(ages, keep)).toEqualTypeOf<Promise<Map<string, number>>>()
        expectTypeOf(filterKeysAsync(record, keep)).toEqualTypeOf<Promise<Partial<{ a: number; b: string }>>>()
        expectTypeOf(filterKeysAsync(user, keepLater)).toEqualTypeOf<Promise<Partial<User>>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(filterKeysAsync(lookup, keep, { concurrency: 2 })).toEqualTypeOf<
          Promise<Map<string, number | string>>
        >()
        expectTypeOf(filterKeysAsync(record, keep, {})).toEqualTypeOf<Promise<Partial<{ a: number; b: string }>>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void filterKeysAsync(lookup, (key, value, container, ctx) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return true
        })
        void filterKeysAsync(record, (key, value, container, ctx) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          expectTypeOf(ctx).toEqualTypeOf<{ stop: () => void }>()
          return true
        })
      })
    })

    it('should give a record of number keys for one', () => {
      typeOnly(() => {
        expectTypeOf(filterKeysAsync(names, keep)).toEqualTypeOf<Promise<Record<number, string>>>()
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(filterKeysAsync(anything, keep)).toEqualTypeOf<Promise<any>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable is not a Map or an object
        void filterKeysAsync(iterable, keep)
        // @ts-expect-error a generator is not a Map or an object
        void filterKeysAsync(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        void filterKeysAsync(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        void filterKeysAsync(stream, keep)
        // @ts-expect-error a string is not a Map or an object
        void filterKeysAsync('ab', keep)
        // @ts-expect-error a typed array is not a Map or an object
        void filterKeysAsync(new Uint8Array(2), keep)
        // @ts-expect-error an array has no keys to filter by
        void filterKeysAsync(numbers, keep)
        // @ts-expect-error a Set has no keys to filter by
        void filterKeysAsync(set, keep)
        // @ts-expect-error the predicate gives a boolean
        void filterKeysAsync(lookup, giveText)
        // @ts-expect-error concurrency is a number
        void filterKeysAsync(lookup, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        void filterKeysAsync(lookup, keep, { limit: 2 })
      })
    })
  })
})
