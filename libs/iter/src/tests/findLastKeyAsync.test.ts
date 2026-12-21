import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastKeyAsync } from '../findLastKeyAsync'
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
declare const map: Map<string, number | string>
declare const readonlyMap: ReadonlyMap<string, number>
declare const ages: Ages
declare const set: Set<number>
declare const record: { a: number; b: string }
declare const user: User
declare const iterable: Iterable<number>
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>
declare const giveText: () => string

function* generate() {
  yield 1
}

describe(findLastKeyAsync.name, () => {
  it('examples', async () => {
    await expect(
      (async () => {
        assert.strictEqual(
          await findLastKeyAsync(
            new Map([
              ['a', 2],
              ['b', 2],
              ['c', 1],
            ]),
            async (value) => {
              return value === 2
            }
          ),
          'b',
          'a Map'
        )
        assert.strictEqual(
          await findLastKeyAsync({ a: 1, b: 2 }, async (value) => {
            return value > 2
          }),
          undefined,
          'none'
        )
      })()
    ).resolves.toBeUndefined()
  })

  it('should hand each kind of collection to its form', async () => {
    const calls: unknown[][] = []
    const record = (...args: unknown[]) => {
      calls.push(args)
      return Promise.resolve((args[0] as number) < 3)
    }
    const map = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    expect(await findLastKeyAsync(map, record, { concurrency: 1 })).toBe('b')
    expect(calls).toEqual([
      [3, 'c', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const object = { a: 1, b: 2, c: 3 }
    expect(await findLastKeyAsync(object, record, { concurrency: 1 })).toBe('b')
    expect(calls).toEqual([
      [3, 'c', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should hand the options on to each form', async () => {
    const ok = () => {
      return true
    }
    const options = { concurrency: 0 }
    await expect(findLastKeyAsync(new Map([['a', 1]]), ok, options)).rejects.toThrow(RangeError)
    await expect(findLastKeyAsync({ a: 1 }, ok, options)).rejects.toThrow(RangeError)
  })

  it('should refuse a collection it has no form for', async () => {
    const loose = findLastKeyAsync as (collection: object, predicate: () => boolean) => Promise<unknown>
    const ok = () => {
      return true
    }
    await expect(loose([1], ok)).rejects.toThrow(new TypeError('findLastKeyAsync does not take an array.'))
    await expect(loose(new Set([1]), ok)).rejects.toThrow(new TypeError('findLastKeyAsync does not take a Set.'))
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyAsync(map, keep)).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findLastKeyAsync(readonlyMap, keepLater)).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findLastKeyAsync(ages, keep)).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findLastKeyAsync(record, keep)).toEqualTypeOf<Promise<'a' | 'b' | undefined>>()
        expectTypeOf(findLastKeyAsync(user, keepLater)).toEqualTypeOf<Promise<'name' | 'age' | undefined>>()
      })
    })

    it('should take the options', () => {
      typeOnly(() => {
        expectTypeOf(findLastKeyAsync(map, keep, { concurrency: 2 })).toEqualTypeOf<Promise<string | undefined>>()
        expectTypeOf(findLastKeyAsync(record, keep, {})).toEqualTypeOf<Promise<'a' | 'b' | undefined>>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        void findLastKeyAsync(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        void findLastKeyAsync(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is not a Map or an object
        void findLastKeyAsync(numbers, keep)
        // @ts-expect-error a Set is not a Map or an object
        void findLastKeyAsync(set, keep)
        // @ts-expect-error an Iterable is not a Map or an object
        void findLastKeyAsync(iterable, keep)
        // @ts-expect-error a generator is not a Map or an object
        void findLastKeyAsync(generate(), keep)
        // @ts-expect-error a string is not a Map or an object
        void findLastKeyAsync('ab', keep)
        // @ts-expect-error the predicate gives a boolean
        void findLastKeyAsync(map, giveText)
        // @ts-expect-error concurrency is a number
        void findLastKeyAsync(map, keep, { concurrency: '2' })
        // @ts-expect-error no such option
        void findLastKeyAsync(map, keep, { limit: 2 })
      })
    })
  })
})
