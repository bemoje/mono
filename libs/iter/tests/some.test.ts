import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { some } from '../src/some'
import { someInAsyncIterable } from '../src/core/someInAsyncIterable'
import { someInIterable } from '../src/core/someInIterable'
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

function* generate() {
  yield 1
}

describe(some.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        some([1, 2, 3], (value) => {
          return value > 2
        }),
        true,
        'an array'
      )
      assert.strictEqual(
        some(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 2
          }
        ),
        false,
        'a Map'
      )
      assert.strictEqual(
        some(new Set([1, 2, 3]), (value) => {
          return value > 2
        }),
        true,
        'a Set'
      )
      assert.strictEqual(
        some({ a: 1, b: 2 }, (value) => {
          return value > 2
        }),
        false,
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const isAboveTwo = (...args: unknown[]) => {
      calls.push(args)
      return (args[0] as number) > 2
    }

    const array = [1, 2, 3]
    expect(some(array, isAboveTwo)).toBe(true)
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
    expect(some(map, isAboveTwo)).toBe(false)
    expect(calls).toEqual([
      [1, 'a', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    expect(some(set, isAboveTwo)).toBe(false)
    expect(calls).toEqual([
      [1, 1, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(some(object, isAboveTwo)).toBe(false)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should carry its forms for other iterables', () => {
    expect(some.iterable).toBe(someInIterable)
    expect(some.asyncIterable).toBe(someInAsyncIterable)
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = some(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.endsWith('o')
    })
    expect(result).toBe(true)
    expectTypeOf(result).toEqualTypeOf<boolean>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(some(numbers, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(readonlyNumbers, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some([1, 2, 3] as const, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(map, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(readonlyMap, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(ages, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(set, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(readonlySet, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(record, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(some(user, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        some(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        some(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        some(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
        some(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(some(anything, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        some(iterable, keep)
        // @ts-expect-error a generator has its own function
        some(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        some(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        some(stream, keep)
        // @ts-expect-error a string has its own function
        some('ab', keep)
        // @ts-expect-error a typed array has its own function
        some(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        some(numbers, keepLater)
        // @ts-expect-error a sync form takes no options
        some(numbers, keep, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(some.iterable).toEqualTypeOf<typeof someInIterable>()
        expectTypeOf(some.asyncIterable).toEqualTypeOf<typeof someInAsyncIterable>()
      })
    })
  })
})
