import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { find } from '../src/find'
import { findInAsyncIterable } from '../src/core/findInAsyncIterable'
import { findInIterable } from '../src/core/findInIterable'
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
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>
declare const isText: (value: unknown) => value is string
declare const isNumber: (value: unknown) => value is number

function* generate() {
  yield 1
}

describe(find.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        find([1, 2, 3], (value) => {
          return value > 1
        }),
        2,
        'an array'
      )
      assert.strictEqual(
        find(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 1
          }
        ),
        2,
        'a Map'
      )
      assert.strictEqual(
        find(new Set([1, 2, 3]), (value) => {
          return value > 1
        }),
        2,
        'a Set'
      )
      assert.strictEqual(
        find({ a: 1, b: 2 }, (value) => {
          return value > 1
        }),
        2,
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const isTwo = (...args: unknown[]) => {
      calls.push(args)
      return args[0] === 2
    }

    const array = [1, 2, 3]
    expect(find(array, isTwo)).toBe(2)
    expect(array).toEqual([1, 2, 3])
    expect(calls).toEqual([
      [1, 0, array],
      [2, 1, array],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect(find(map, isTwo)).toBe(2)
    expect(calls).toEqual([
      [1, 'a', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    expect(find(set, isTwo)).toBe(2)
    expect(calls).toEqual([
      [1, 1, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(find(object, isTwo)).toBe(2)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should carry its forms for other iterables', () => {
    expect(find.iterable).toBe(findInIterable)
    expect(find.asyncIterable).toBe(findInAsyncIterable)
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = find(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.endsWith('o')
    })
    expect(result).toBe('two')
    expectTypeOf(result).toEqualTypeOf<string | undefined>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(find(numbers, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(find(readonlyNumbers, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(find([1, 2, 3] as const, keep)).toEqualTypeOf<1 | 2 | 3 | undefined>()
        expectTypeOf(find(map, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(find(readonlyMap, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(find(ages, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(find(set, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(find(readonlySet, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(find(record, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(find(user, keep)).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(find(mixed, isText)).toEqualTypeOf<string | undefined>()
        expectTypeOf(find(map, isNumber)).toEqualTypeOf<number | undefined>()
        expectTypeOf(find(set, isText)).toEqualTypeOf<string | undefined>()
        expectTypeOf(find(record, isText)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        find(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        find(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        find(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
        find(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(find(anything, keep)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        find(iterable, keep)
        // @ts-expect-error a generator has its own function
        find(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        find(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        find(stream, keep)
        // @ts-expect-error a string has its own function
        find('ab', keep)
        // @ts-expect-error a typed array has its own function
        find(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        find(numbers, keepLater)
        // @ts-expect-error a sync form takes no options
        find(numbers, keep, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(find.iterable).toEqualTypeOf<typeof findInIterable>()
        expectTypeOf(find.asyncIterable).toEqualTypeOf<typeof findInAsyncIterable>()
      })
    })
  })
})
