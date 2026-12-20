import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastAsync } from '../findLastAsync'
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

describe(findLastAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastAsync([1, 2, 3], async (value) => {
            return value > 1
          }),
          3,
          'an array'
        )
        assert.strictEqual(
          await findLastAsync(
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
          await findLastAsync(new Set([1, 2, 3]), async (value) => {
            return value > 1
          }),
          3,
          'a Set'
        )
        assert.strictEqual(
          await findLastAsync({ a: 1, b: 2 }, async (value) => {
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
    expect(await findLastAsync(array, record)).toBe(3)
    expect(array).toEqual([1, 2, 3])
    expect(calls).toEqual([
      [3, 2, array],
      [2, 1, array],
      [1, 0, array],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect(await findLastAsync(map, record)).toBe(2)
    expect(calls).toEqual([
      [2, 'b', map],
      [1, 'a', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    expect(await findLastAsync(set, record)).toBe(2)
    expect(calls).toEqual([
      [2, 2, set],
      [1, 1, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(await findLastAsync(object, record)).toBe(2)
    expect(calls).toEqual([
      [2, 'b', object],
      [1, 'a', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const ok = () => {
      return true
    }
    const options = { concurrency: 0 }
    await expect(findLastAsync([1], ok, options)).rejects.toThrow(RangeError)
    await expect(findLastAsync(new Map([['a', 1]]), ok, options)).rejects.toThrow(RangeError)
    await expect(findLastAsync(new Set([1]), ok, options)).rejects.toThrow(RangeError)
    await expect(findLastAsync({ a: 1 }, ok, options)).rejects.toThrow(RangeError)
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(findLastAsync(numbers, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastAsync(readonlyNumbers, keepLater)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastAsync([1, 2, 3] as const, keep)).toEqualTypeOf<Promise<1 | 2 | 3 | undefined>>()
        expectTypeOf(findLastAsync(map, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findLastAsync(readonlyMap, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastAsync(ages, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastAsync(set, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findLastAsync(readonlySet, keep)).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastAsync(record, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findLastAsync(user, keep)).toEqualTypeOf<Promise<number | string | undefined>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastAsync(numbers, keep, { concurrency: 2 })).toEqualTypeOf<Promise<number | undefined>>()
        expectTypeOf(findLastAsync(map, keep, {})).toEqualTypeOf<Promise<number | string | undefined>>()
        expectTypeOf(findLastAsync(set, keep, { concurrency: 1 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
        expectTypeOf(findLastAsync(record, keep, { concurrency: 1 })).toEqualTypeOf<
          Promise<number | string | undefined>
        >()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void findLastAsync(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        void findLastAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        void findLastAsync(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
        void findLastAsync(record, (value, key, container) => {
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
        void findLastAsync(iterable, keep)
        // @ts-expect-error a generator has its own function
        void findLastAsync(generate(), keep)
        // @ts-expect-error a string has its own function
        void findLastAsync('ab', keep)
        // @ts-expect-error a typed array has its own function
        void findLastAsync(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        void findLastAsync(mixed, giveText)
        // @ts-expect-error concurrency is a number
        void findLastAsync(numbers, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        void findLastAsync(numbers, keep, { limit: 2 })
      })
    })
  })
})
