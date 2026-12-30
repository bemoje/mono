import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLast } from '../src/findLast'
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

describe(findLast.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLast([1, 2, 3], (value) => {
          return value > 1
        }),
        3,
        'an array'
      )
      assert.strictEqual(
        findLast(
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
        findLast(new Set([1, 2, 3]), (value) => {
          return value > 1
        }),
        3,
        'a Set'
      )
      assert.strictEqual(
        findLast({ a: 1, b: 2 }, (value) => {
          return value > 1
        }),
        2,
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const isBelowThree = (...args: unknown[]) => {
      calls.push(args)
      return (args[0] as number) < 3
    }

    const array = [1, 2, 3]
    expect(findLast(array, isBelowThree)).toBe(2)
    expect(array).toEqual([1, 2, 3])
    expect(calls).toEqual([
      [3, 2, array],
      [2, 1, array],
    ])
    expect(calls[0]?.[2]).toBe(array)

    calls.length = 0
    const map = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    expect(findLast(map, isBelowThree)).toBe(2)
    expect(calls).toEqual([
      [3, 'c', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2, 3])
    expect(findLast(set, isBelowThree)).toBe(2)
    expect(calls).toEqual([
      [3, 3, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2, c: 3 }
    expect(findLast(object, isBelowThree)).toBe(2)
    expect(calls).toEqual([
      [3, 'c', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = findLast(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.endsWith('o')
    })
    expect(result).toBe('two')
    expectTypeOf(result).toEqualTypeOf<string | undefined>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(findLast(numbers, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLast(readonlyNumbers, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLast([1, 2, 3] as const, keep)).toEqualTypeOf<1 | 2 | 3 | undefined>()
        expectTypeOf(findLast(map, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(findLast(readonlyMap, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLast(ages, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLast(set, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(findLast(readonlySet, keep)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLast(record, keep)).toEqualTypeOf<number | string | undefined>()
        expectTypeOf(findLast(user, keep)).toEqualTypeOf<number | string | undefined>()
      })
    })

    it('should narrow by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(findLast(mixed, isText)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findLast(map, isNumber)).toEqualTypeOf<number | undefined>()
        expectTypeOf(findLast(set, isText)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findLast(record, isText)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLast(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        findLast(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        findLast(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
        findLast(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(findLast(anything, keep)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        findLast(iterable, keep)
        // @ts-expect-error a generator has its own function
        findLast(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        findLast(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        findLast(stream, keep)
        // @ts-expect-error a string has its own function
        findLast('ab', keep)
        // @ts-expect-error a typed array has its own function
        findLast(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        findLast(numbers, keepLater)
        // @ts-expect-error a sync form takes no options
        findLast(numbers, keep, { concurrency: 2 })
      })
    })
  })
})
