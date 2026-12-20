import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findAsync } from '../findAsync'
import { findInIterableAsync } from '../core/findInIterableAsync'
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
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>
declare const giveText: () => string

function* generate() {
  yield 1
}

describe(findAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findAsync([1, 2, 3], async (value) => {
            return value > 1
          }),
          2,
          'an array'
        )
        assert.strictEqual(
          await findAsync(
            new Map([
              ['a', 1],
              ['b', 2],
            ]),
            async (value) => {
              return value > 1
            }
          ),
          2,
          'a Map'
        )
        assert.strictEqual(
          await findAsync(new Set([1, 2, 3]), async (value) => {
            return value > 1
          }),
          2,
          'a Set'
        )
        assert.strictEqual(
          await findAsync({ a: 1, b: 2 }, async (value) => {
            return value > 1
          }),
          2,
          'a plain object'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const record = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve((args[0] as number) > 1)
    }
    const array = [1, 2, 3]
    expect(await findAsync(array, record)).toBe(2)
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
    expect(await findAsync(map, record)).toBe(2)
    expect(calls).toEqual([
      [1, 'a', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    expect(await findAsync(set, record)).toBe(2)
    expect(calls).toEqual([
      [1, 1, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(await findAsync(object, record)).toBe(2)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const ok = () => {
      return true
    }
    const options = { concurrency: 0 }
    await expect(findAsync([1], ok, options)).rejects.toThrow(RangeError)
    await expect(findAsync(new Map([['a', 1]]), ok, options)).rejects.toThrow(RangeError)
    await expect(findAsync(new Set([1]), ok, options)).rejects.toThrow(RangeError)
    await expect(findAsync({ a: 1 }, ok, options)).rejects.toThrow(RangeError)
  })

  it('should carry its form for other iterables', () => {
    expect(findAsync.iterable).toBe(findInIterableAsync)
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(findAsync(numbers, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findAsync(readonlyNumbers, keepLater)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<1 | 2 | 3 | undefined>>()
        expectTypeOf(findAsync(map, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findAsync(readonlyMap, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findAsync(ages, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findAsync(set, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findAsync(readonlySet, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findAsync(record, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findAsync(user, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findAsync(numbers, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findAsync(map, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findAsync(set, keep, { concurrency: 1 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findAsync(record, keep, { concurrency: 1 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void findAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        void findAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        void findAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
        void findAsync(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        void findAsync(iterable, keep)
        // @ts-expect-error a generator has its own function
        void findAsync(generate(), keep)
        // @ts-expect-error a string has its own function
        void findAsync('ab', keep)
        // @ts-expect-error a typed array has its own function
        void findAsync(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        void findAsync(mixed, giveText)
        // @ts-expect-error concurrency is a number
        void findAsync(numbers, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        void findAsync(numbers, keep, { limit: 2 })
      })
    })

    it('should carry the type of its form', () => {
      typeOnly(() => {
        expectTypeOf(findAsync.iterable).toEqualTypeOf<typeof findInIterableAsync>()
      })
    })
  })
})
