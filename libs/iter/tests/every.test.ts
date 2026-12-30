import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { every } from '../src/every'
import { everyInAsyncIterable } from '../src/core/everyInAsyncIterable'
import { everyInIterable } from '../src/core/everyInIterable'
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
declare const isNumber: (value: unknown) => value is number
declare const readonlyMixed: readonly (number | string)[]
declare const readonlyMixedMap: ReadonlyMap<string, number | string>
declare const readonlyMixedSet: ReadonlySet<number | string>
declare const options: { a: number | string; b?: number }
declare const keepLater: () => Promise<boolean>

function* generate() {
  yield 1
}

describe(every.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        every([1, 2, 3], (value) => {
          return value > 0
        }),
        true,
        'an array'
      )
      assert.strictEqual(
        every(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (value) => {
            return value > 0
          }
        ),
        true,
        'a Map'
      )
      assert.strictEqual(
        every(new Set([1, 2, 3]), (value) => {
          return value > 0
        }),
        true,
        'a Set'
      )
      assert.strictEqual(
        every({ a: 1, b: 2 }, (value) => {
          return value > 0
        }),
        true,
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
    expect(every(array, isBelowThree)).toBe(false)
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
    expect(every(map, isBelowThree)).toBe(true)
    expect(calls).toEqual([
      [1, 'a', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    expect(every(set, isBelowThree)).toBe(true)
    expect(calls).toEqual([
      [1, 1, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(every(object, isBelowThree)).toBe(true)
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should carry its forms for other iterables', () => {
    expect(every.iterable).toBe(everyInIterable)
    expect(every.asyncIterable).toBe(everyInAsyncIterable)
  })

  it('should refuse a Promise, of which every value would pass', () => {
    expect(() => {
      // @ts-expect-error a Promise is to be awaited first
      return every(Promise.resolve([1]), () => {
        return false
      })
    }).toThrow(
      new TypeError('every takes an array, a Map, a Set or a plain object, not a Promise: await it first.')
    )
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = every(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.length === 3
    })
    expect(result).toBe(true)
    expectTypeOf(result).toEqualTypeOf<boolean>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(every(numbers, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(readonlyNumbers, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every([1, 2, 3] as const, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(map, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(readonlyMap, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(ages, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(set, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(readonlySet, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(record, keep)).toEqualTypeOf<boolean>()
        expectTypeOf(every(user, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        every(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
          return true
        })
        every(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        every(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
          return true
        })
        every(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should narrow the collection by a type guard', () => {
      typeOnly(() => {
        if (every(mixed, isNumber)) {
          expectTypeOf(mixed).toEqualTypeOf<number[]>()
        } else {
          expectTypeOf(mixed).toEqualTypeOf<(number | string)[]>()
        }
        if (every(readonlyMixed, isNumber)) {
          expectTypeOf(readonlyMixed).toEqualTypeOf<readonly number[]>()
        }
        if (every(map, isNumber)) {
          expectTypeOf(map).toEqualTypeOf<Map<string, number>>()
        }
        if (every(readonlyMixedMap, isNumber)) {
          expectTypeOf(readonlyMixedMap).toEqualTypeOf<ReadonlyMap<string, number>>()
        }
        if (every(set, isNumber)) {
          expectTypeOf(set).toEqualTypeOf<Set<number>>()
        }
        if (every(readonlyMixedSet, isNumber)) {
          expectTypeOf(readonlyMixedSet).toEqualTypeOf<ReadonlySet<number>>()
        }
        if (every(options, isNumber)) {
          expectTypeOf(options.a).toEqualTypeOf<number>()
          expectTypeOf(options.b).toEqualTypeOf<number | undefined>()
        } else {
          expectTypeOf(options.a).toEqualTypeOf<number | string>()
        }
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(every(anything, keep)).toEqualTypeOf<boolean>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        every(iterable, keep)
        // @ts-expect-error a generator has its own function
        every(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        every(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        every(stream, keep)
        // @ts-expect-error a string has its own function
        every('ab', keep)
        // @ts-expect-error a typed array has its own function
        every(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        every(numbers, keepLater)
        // @ts-expect-error a sync form takes no options
        every(numbers, keep, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(every.iterable).toEqualTypeOf<typeof everyInIterable>()
        expectTypeOf(every.asyncIterable).toEqualTypeOf<typeof everyInAsyncIterable>()
      })
    })
  })
})
