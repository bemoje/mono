import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { lastKeyOf } from '../src/lastKeyOf'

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

describe(lastKeyOf.name, () => {
  it('examples', () => {
    expect(() => {
      assert.strictEqual(
        lastKeyOf(
          new Map([
            ['a', 1],
            ['b', 1],
          ]),
          1
        ),
        'b',
        'a Map'
      )
      assert.strictEqual(lastKeyOf({ a: 1, b: 1 }, 1), 'b', 'a plain object')
    }).not.toThrow()
  })

  it('should hand each kind of collection to its form', () => {
    const first = {}
    const second = {}
    const map = new Map([
      [first, 1],
      [second, 1],
    ])
    expect(lastKeyOf(map, 1)).toBe(second)
    expect(lastKeyOf(map, 2)).toBeUndefined()
    expect(map.size).toBe(2)

    const object = { a: 1, b: 1 }
    expect(lastKeyOf(object, 1)).toBe('b')
    expect(lastKeyOf(object, 2)).toBeUndefined()
    expect(object).toEqual({ a: 1, b: 1 })
  })

  it('should refuse a collection it has no form for', () => {
    const loose = lastKeyOf as (collection: object, value: unknown) => unknown
    expect(() => {
      return loose([1], 1)
    }).toThrow(TypeError)
    expect(() => {
      return loose(new Set([1]), 1)
    }).toThrow(TypeError)
  })

  it('should look only at the own string keys of an object, __proto__ among them', () => {
    expect(lastKeyOf(Object.assign(Object.create(null) as object, { a: 1 }), 1)).toBe('a')
    expect(lastKeyOf({ [Symbol('s')]: 1, a: 2 } as { a: number }, 1)).toBeUndefined()
    const withProto = JSON.parse('{"b":1,"__proto__":0,"a":2}') as Record<string, number>
    expect(lastKeyOf(withProto, 0)).toBe('__proto__')
  })

  it('should take a number key as its string, with its value', () => {
    const numbered = { 1: 'one', 2: 'two' }
    const result = lastKeyOf(numbered, 'two')
    expect(result).toBe('2')
    expectTypeOf(result).toEqualTypeOf<'1' | '2' | undefined>()
  })

  describe('types', () => {
    it('should infer the result for each kind of collection', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOf(map, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOf(readonlyMap, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOf(ages, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOf(record, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(lastKeyOf(user, 'x')).toEqualTypeOf<'name' | 'age' | undefined>()
      })
    })

    it('should take any, which may be each kind', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOf(anything, 1)).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error an array is not a Map or an object
        lastKeyOf(numbers, 1)
        // @ts-expect-error a Set is not a Map or an object
        lastKeyOf(set, 1)
        // @ts-expect-error an Iterable is not a Map or an object
        lastKeyOf(iterable, 1)
        // @ts-expect-error a generator is not a Map or an object
        lastKeyOf(generate(), 1)
        // @ts-expect-error a Promise is to be awaited first
        lastKeyOf(later, 1)
        // @ts-expect-error an AsyncIterable is no plain object
        lastKeyOf(stream, 1)
        // @ts-expect-error a string is not a Map or an object
        lastKeyOf('ab', 'a')
        // @ts-expect-error a typed array is not a Map or an object
        lastKeyOf(new Uint8Array(2), 1)
        // @ts-expect-error the value is a number, as the Map holds
        lastKeyOf(readonlyMap, 'x')
        // @ts-expect-error the value is a number or a string, as the object holds
        lastKeyOf(record, true)
      })
    })
  })
})
