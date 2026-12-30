import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { filterKeys } from '../src/filterKeys'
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

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = filterKeys(numbered, (key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return key > '1'
    })
    expect(result).toEqual({ 2: 'two' })
    expectTypeOf(result).toEqualTypeOf<{ 1?: string; 2?: string }>()
  })

  it('should keep an optional key that a type guard names optional', () => {
    const options: { a?: number; b: string } = { b: 'x' }
    const result = filterKeys(options, (key) => {
      return key === 'a'
    })
    expect(result).toEqual({})
    expect(result.a).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ a?: number }>()
    expectTypeOf(result).toEqualTypeOf<Pick<typeof options, 'a'>>()
  })

  it('should narrow the number keys of an object by a type guard on their strings', () => {
    const result = filterKeys({ 1: 'one', 2: 'two' }, (key) => {
      return key === '2'
    })
    expect(result).toEqual({ 2: 'two' })
    expectTypeOf(result).toEqualTypeOf<{ 2: string }>()
  })

  it('should say that a record may lack the keys that a type guard names', () => {
    const counts: Record<string, number> = { b: 1 }
    const named = filterKeys(counts, (key) => {
      return key === 'a' || key === 'b'
    })
    expect(named).toEqual({ b: 1 })
    expectTypeOf(named).toEqualTypeOf<{ a?: number; b?: number }>()
    const prefixed = filterKeys(counts, (key): key is `x${string}` => {
      return key.startsWith('x')
    })
    expect(prefixed).toEqual({})
    expectTypeOf(prefixed).toEqualTypeOf<Record<`x${string}`, number>>()
    const patterned: Record<`x${string}`, number> = { x1: 1, x2: 2 }
    const first = filterKeys(patterned, (key) => {
      return key === 'x1'
    })
    expect(first).toEqual({ x1: 1 })
    expectTypeOf(first).toEqualTypeOf<{ x1?: number }>()
  })

  it('should give a record for a record, with no undefined in its values', () => {
    const counts: Record<string, number> = { a: 1, b: 2 }
    const result: Record<string, number> = filterKeys(counts, (key) => {
      return key > 'a'
    })
    expect(result).toEqual({ b: 2 })
    expectTypeOf(
      filterKeys(counts, (key) => {
        return key > 'a'
      })
    ).toEqualTypeOf<Record<string, number>>()
    const withKnownKey: { a: number; [key: string]: number } = { a: 1 }
    const kept = filterKeys(withKnownKey, (key) => {
      return key > 'a'
    })
    expect(kept.a).toBeUndefined()
    expectTypeOf(kept.a).toEqualTypeOf<number | undefined>()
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

    it('should give a record of number keys for one', () => {
      typeOnly(() => {
        expectTypeOf(filterKeys(names, keep)).toEqualTypeOf<Record<number, string>>()
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(filterKeys(anything, keep)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable is not a Map or an object
        filterKeys(iterable, keep)
        // @ts-expect-error a generator is not a Map or an object
        filterKeys(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        filterKeys(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        filterKeys(stream, keep)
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
