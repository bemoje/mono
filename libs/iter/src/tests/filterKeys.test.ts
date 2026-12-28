import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterKeys } from '../filterKeys'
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
declare const keep: () => boolean
declare const keepLater: () => Promise<boolean>
declare const isFirst: (key: string) => key is 'a'

function* generate() {
  yield 1
}

describe(filterKeys.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        filterKeys(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
          (key) => {
            return key > 'a'
          }
        ),
        new Map([['b', 2]]),
        'a Map'
      )
      assert.deepStrictEqual(
        filterKeys({ a: 1, b: 2 }, (key) => {
          return key > 'a'
        }),
        { b: 2 },
        'a plain object'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const keepAfterA = (...args: unknown[]) => {
      calls.push(args)
      return (args[0] as string) > 'a'
    }

    const lookupOfNumbers = new Map([
      ['a', 1],
      ['b', 2],
    ])
    const keptMap = filterKeys(lookupOfNumbers, keepAfterA)
    expect(keptMap).toBeInstanceOf(Map)
    expect(keptMap).not.toBe(lookupOfNumbers)
    expect([...keptMap]).toEqual([['b', 2]])
    expect(lookupOfNumbers.size).toBe(2)
    expect(calls).toEqual([
      ['a', 1, lookupOfNumbers],
      ['b', 2, lookupOfNumbers],
    ])
    expect(calls[0]?.[2]).toBe(lookupOfNumbers)

    calls.length = 0
    const object = { a: 1, b: 2 }
    const keptObject = filterKeys(object, keepAfterA)
    expect(keptObject).toEqual({ b: 2 })
    expect(Object.getPrototypeOf(keptObject)).toBe(Object.prototype)
    expect(object).toEqual({ a: 1, b: 2 })
    expect(calls).toEqual([
      ['a', 1, object],
      ['b', 2, object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should refuse a collection it has no form for', () => {
    const loose = filterKeys as (collection: object, predicate: () => boolean) => unknown
    expect(() => {
      return loose([1], () => {
        return true
      })
    }).toThrow(TypeError)
    expect(() => {
      return loose(new Set([1]), () => {
        return true
      })
    }).toThrow(TypeError)
  })

  it('should keep an own __proto__ key of an object as an own key', () => {
    const object = JSON.parse('{"__proto__":1,"a":2}') as Record<string, number>
    const result = filterKeys(object, () => {
      return true
    })
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(filterKeys(lookup, keep)).toEqualTypeOf<Map<string, number | string>>()
        expectTypeOf(filterKeys(readonlyLookup, keep)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filterKeys(ages, keep)).toEqualTypeOf<Map<string, number>>()
        expectTypeOf(filterKeys(record, keep)).toEqualTypeOf<Partial<{ a: number; b: string }>>()
        expectTypeOf(filterKeys(user, keep)).toEqualTypeOf<Partial<User>>()
      })
    })

    it('should narrow the keys by a type guard', () => {
      typeOnly(() => {
        expectTypeOf(filterKeys(lookup, isFirst)).toEqualTypeOf<Map<'a', number | string>>()
        expectTypeOf(filterKeys(readonlyLookup, isFirst)).toEqualTypeOf<Map<'a', number>>()
        expectTypeOf(filterKeys(ages, isFirst)).toEqualTypeOf<Map<'a', number>>()
        expectTypeOf(filterKeys(record, isFirst)).toEqualTypeOf<{ a: number }>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        filterKeys(lookup, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        filterKeys(record, (key, value, container) => {
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable is not a Map or an object
        filterKeys(iterable, keep)
        // @ts-expect-error a generator is not a Map or an object
        filterKeys(generate(), keep)
        // @ts-expect-error a string is not a Map or an object
        filterKeys('ab', keep)
        // @ts-expect-error a typed array is not a Map or an object
        filterKeys(new Uint8Array(2), keep)
        // @ts-expect-error an array has no keys to filter by
        filterKeys(numbers, keep)
        // @ts-expect-error a Set has no keys to filter by
        filterKeys(set, keep)
        // @ts-expect-error the predicate gives a boolean
        filterKeys(lookup, keepLater)
        // @ts-expect-error a sync form takes no options
        filterKeys(lookup, keep, { concurrency: 2 })
      })
    })
  })
})
