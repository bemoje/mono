import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLastKey } from '../src/findLastKey'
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
declare const later: Promise<{ a: number }>
declare const stream: AsyncIterable<number>
declare const anything: any
declare const keep: () => boolean
declare const giveText: () => string

function* generate() {
  yield 1
}

describe(findLastKey.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        findLastKey(
          new Map([
            ['a', 2],
            ['b', 2],
            ['c', 1],
          ]),
          (value) => {
            return value === 2
          }
        ),
        'b',
        'a Map'
      )
      assert.strictEqual(
        findLastKey({ a: 1, b: 2 }, (value) => {
          return value > 2
        }),
        undefined,
        'none'
      )
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const calls: unknown[][] = []
    const record = (...args: unknown[]) => {
      calls.push(args)
      return (args[0] as number) > 1
    }
    const map = new Map([
      ['a', 1],
      ['b', 2],
    ])
    expect(findLastKey(map, record)).toBe('b')
    expect(calls).toEqual([[2, 'b', map]])
    expect(calls[0]?.[2]).toBe(map)
    expect(map.size).toBe(2)

    calls.length = 0
    const object = { a: 1, b: 2 }
    expect(findLastKey(object, record)).toBe('b')
    expect(calls).toEqual([[2, 'b', object]])
    expect(calls[0]?.[2]).toBe(object)
    expect(object).toEqual({ a: 1, b: 2 })
  })

  it('should refuse a collection it has no form for', () => {
    const loose = findLastKey as (collection: object, predicate: () => boolean) => unknown
    const ok = () => {
      return true
    }
    expect(() => {
      return loose([1], ok)
    }).toThrow(new TypeError('findLastKey takes a Map or a plain object, not an array.'))
    expect(() => {
      return loose(new Set([1]), ok)
    }).toThrow(new TypeError('findLastKey takes a Map or a plain object, not a Set.'))
    expect(() => {
      return loose(generate(), ok)
    }).toThrow(TypeError)
  })

  it('should read no further once it is found', () => {
    const seen: unknown[][] = []
    const isTwo = (value: number, key: string) => {
      seen.push([value, key])
      return value === 2
    }
    const expected = [
      [3, 'c'],
      [2, 'b'],
    ]
    const map = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    expect(findLastKey(map, isTwo)).toBe('b')
    expect(seen).toEqual(expected)
    seen.length = 0
    expect(findLastKey({ a: 1, b: 2, c: 3 }, isTwo)).toBe('b')
    expect(seen).toEqual(expected)
  })

  it('should give the last key of several, also one that is falsy', () => {
    const isTwo = (value: number) => {
      return value === 2
    }
    const map = new Map([
      [6, 2],
      [0, 2],
      [5, 1],
    ])
    expect(findLastKey(map, isTwo)).toBe(0)
    expect(findLastKey({ a: 2, b: 2, c: 2 }, isTwo)).toBe('c')
  })

  it('should give undefined when it holds for none, and for an empty collection', () => {
    const isTwo = (value: number) => {
      return value === 2
    }
    expect(findLastKey(new Map([['a', 1]]), isTwo)).toBeUndefined()
    expect(findLastKey(new Map<string, number>(), isTwo)).toBeUndefined()
    expect(findLastKey({ a: 1 }, isTwo)).toBeUndefined()
    expect(findLastKey({}, isTwo)).toBeUndefined()
  })

  it('should look only at the own string keys of an object, __proto__ among them', () => {
    const isTwo = (value: number) => {
      return value === 2
    }
    expect(findLastKey(Object.assign(Object.create(null) as object, { a: 2 }), isTwo)).toBe('a')
    expect(findLastKey({ [Symbol('s')]: 2, a: 1 } as { a: number }, isTwo)).toBeUndefined()
    const withProto = JSON.parse('{"b":1,"__proto__":2,"a":1}') as Record<string, number>
    expect(findLastKey(withProto, isTwo)).toBe('__proto__')
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = findLastKey(numbered, (value, key) => {
      expectTypeOf(key).toEqualTypeOf<'1' | '2'>()
      return value.endsWith('o')
    })
    expect(result).toBe('2')
    expectTypeOf(result).toEqualTypeOf<'1' | '2' | undefined>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(findLastKey(map, keep)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findLastKey(readonlyMap, keep)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findLastKey(ages, keep)).toEqualTypeOf<string | undefined>()
        expectTypeOf(findLastKey(record, keep)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(findLastKey(user, keep)).toEqualTypeOf<'name' | 'age' | undefined>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        findLastKey(map, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number | string>>()
          return true
        })
        findLastKey(record, (value, key, container) => {
          expectTypeOf(value).toEqualTypeOf<number | string>()
          expectTypeOf(key).toEqualTypeOf<'a' | 'b'>()
          expectTypeOf(container).toEqualTypeOf<{ a: number; b: string }>()
          return true
        })
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(findLastKey(anything, keep)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is not a Map or an object
        findLastKey(numbers, keep)
        // @ts-expect-error a Set is not a Map or an object
        findLastKey(set, keep)
        // @ts-expect-error an Iterable is not a Map or an object
        findLastKey(iterable, keep)
        // @ts-expect-error a generator is not a Map or an object
        findLastKey(generate(), keep)
        // @ts-expect-error a Promise is to be awaited first
        findLastKey(later, keep)
        // @ts-expect-error an AsyncIterable is no plain object
        findLastKey(stream, keep)
        // @ts-expect-error a string is not a Map or an object
        findLastKey('ab', keep)
        // @ts-expect-error a typed array is not a Map or an object
        findLastKey(new Uint8Array(2), keep)
        // @ts-expect-error the predicate gives a boolean
        findLastKey(map, giveText)
        // @ts-expect-error it takes no options
        findLastKey(map, keep, { concurrency: 2 })
      })
    })
  })
})
