import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { forEach } from '../src/forEach'
import { forEachInAsyncIterable } from '../src/core/forEachInAsyncIterable'
import { forEachInIterable } from '../src/core/forEachInIterable'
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
declare const note: () => void

function* generate() {
  yield 1
}

describe(forEach.name, () => {
  it('examples', () => {
    expect(() => {
      const seen: unknown[] = []
      forEach([1, 2], (value) => {
        seen.push(value)
      })
      forEach(new Map([['a', 3]]), (value) => {
        seen.push(value)
      })
      forEach(new Set([4]), (value) => {
        seen.push(value)
      })
      forEach({ a: 5 }, (value) => {
        seen.push(value)
      })
      assert.deepStrictEqual(seen, [1, 2, 3, 4, 5], 'an array, a Map, a Set and a plain object')
    }).not.toThrow()
  })

  it('should call the forEach that a subclass has', () => {
    class Doubled extends Set<number> {
      override forEach(callback: (value: number, key: number, set: Set<number>) => void) {
        for (const value of this) {
          callback(value * 2, value, this)
        }
      }
    }
    const seen: number[] = []
    forEach(new Doubled([1, 2]), (value) => {
      seen.push(value)
    })
    expect(seen).toEqual([2, 4])
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const record = (...args: unknown[]) => {
      calls.push(args)
    }

    const array = [1, 2]
    expect(forEach(array, record)).toBeUndefined()
    expect(array).toEqual([1, 2])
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
    expect(forEach(map, record)).toBeUndefined()
    expect([...map]).toEqual([
      ['a', 1],
      ['b', 2],
    ])
    expect(calls).toEqual([
      [1, 'a', map],
      [2, 'b', map],
    ])
    expect(calls[0]?.[2]).toBe(map)

    calls.length = 0
    const set = new Set([1, 2])
    expect(forEach(set, record)).toBeUndefined()
    expect([...set]).toEqual([1, 2])
    expect(calls).toEqual([
      [1, 1, set],
      [2, 2, set],
    ])
    expect(calls[0]?.[2]).toBe(set)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(forEach(object, record)).toBeUndefined()
    expect(object).toEqual({ a: 1, b: 2 })
    expect(calls).toEqual([
      [1, 'a', object],
      [2, 'b', object],
    ])
    expect(calls[0]?.[2]).toBe(object)
  })

  it('should carry its forms for other iterables', () => {
    expect(forEach.iterable).toBe(forEachInIterable)
    expect(forEach.asyncIterable).toBe(forEachInAsyncIterable)
  })

  it('should take a number key as its string, with its value', () => {
    const calls: ['1' | '2', string][] = []
    forEach({ 1: 'one', 2: 'two' }, (value, key) => {
      calls.push([key, value])
    })
    expect(calls).toEqual([
      ['1', 'one'],
      ['2', 'two'],
    ])
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(forEach(numbers, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(readonlyNumbers, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach([1, 2, 3] as const, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(map, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(readonlyMap, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(ages, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(set, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(readonlySet, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(record, note)).toEqualTypeOf<void>()
        expectTypeOf(forEach(user, note)).toEqualTypeOf<void>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        forEach(mixed, (value, index, array) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(index).toEqualTypeOf<number>()
          expectTypeOf(array).toEqualTypeOf<readonly (number | string)[]>()
        })
        forEach(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
        })
        forEach(set, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<number | string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlySet<number | string>>()
        })
        forEach(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(forEach(anything, note)).toEqualTypeOf<void>()
        forEach(anything, (value, key) => {
          expectTypeOf(value).toBeAny()
          expectTypeOf(key).toBeAny()
        })
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an Iterable has its own function
        forEach(iterable, note)
        // @ts-expect-error a generator has its own function
        forEach(generate(), note)
        // @ts-expect-error a Promise is to be awaited first
        forEach(later, note)
        // @ts-expect-error an AsyncIterable is no plain object
        forEach(stream, note)
        // @ts-expect-error a string has its own function
        forEach('ab', note)
        // @ts-expect-error a typed array has its own function
        forEach(new Uint8Array(2), note)
        // @ts-expect-error a sync form takes no options
        forEach(numbers, note, { concurrency: 2 })
      })
    })

    it('should carry the types of its forms', () => {
      typeOnly(() => {
        expectTypeOf(forEach.iterable).toEqualTypeOf<typeof forEachInIterable>()
        expectTypeOf(forEach.asyncIterable).toEqualTypeOf<typeof forEachInAsyncIterable>()
      })
    })
  })
})
