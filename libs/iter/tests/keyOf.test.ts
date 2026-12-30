import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keyOf } from '../src/keyOf'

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

function* generate() {
  yield 1
}

describe(keyOf.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        keyOf(
          new Map([
            ['a', 1],
            ['b', 1],
          ]),
          1
        ),
        'a',
        'a Map'
      )
      assert.strictEqual(keyOf({ a: 1, b: 1 }, 1), 'a', 'a plain object')
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const first = {}
    const second = {}
    const map = new Map([
      [first, 1],
      [second, 1],
    ])
    expect(keyOf(map, 1)).toBe(first)
    expect(keyOf(map, 2)).toBeUndefined()
    expect(map.size).toBe(2)

    const object = { a: 1, b: 1 }
    expect(keyOf(object, 1)).toBe('a')
    expect(keyOf(object, 2)).toBeUndefined()
    expect(object).toEqual({ a: 1, b: 1 })
  })

  it('should refuse a collection it has no form for', () => {
    const loose = keyOf as (collection: object, value: unknown) => unknown
    expect(() => {
      return loose([1], 1)
    }).toThrow(TypeError)
    expect(() => {
      return loose(new Set([1]), 1)
    }).toThrow(TypeError)
  })

  it('should look only at the own string keys of an object, __proto__ among them', () => {
    expect(keyOf(Object.assign(Object.create(null) as object, { a: 1 }), 1)).toBe('a')
    expect(keyOf({ [Symbol('s')]: 1, a: 2 } as { a: number }, 1)).toBeUndefined()
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(keyOf(withProto, 0)).toBe('__proto__')
  })

  it('should compare with ===', () => {
    expect(keyOf({ a: Number.NaN }, Number.NaN)).toBeUndefined()
    expect(keyOf({ a: -0 }, 0)).toBe('a')
    expect(keyOf({ a: {} }, {})).toBeUndefined()
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = keyOf(numbered, 'two')
    expect(result).toBe('2')
    expectTypeOf(result).toEqualTypeOf<'1' | '2' | undefined>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(keyOf(map, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOf(readonlyMap, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOf(ages, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOf(record, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(keyOf(user, 'x')).toEqualTypeOf<'name' | 'age' | undefined>()
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(keyOf(anything, 1)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is not a Map or an object
        keyOf(numbers, 1)
        // @ts-expect-error a Set is not a Map or an object
        keyOf(set, 1)
        // @ts-expect-error an Iterable is not a Map or an object
        keyOf(iterable, 1)
        // @ts-expect-error a generator is not a Map or an object
        keyOf(generate(), 1)
        // @ts-expect-error a Promise is to be awaited first
        keyOf(later, 1)
        // @ts-expect-error an AsyncIterable is no plain object
        keyOf(stream, 1)
        // @ts-expect-error a string is not a Map or an object
        keyOf('ab', 'a')
        // @ts-expect-error a typed array is not a Map or an object
        keyOf(new Uint8Array(2), 1)
        // @ts-expect-error the value is a number, as the Map holds
        keyOf(readonlyMap, 'x')
        // @ts-expect-error the value is a number or a string, as the object holds
        keyOf(record, true)
      })
    })
  })
})
