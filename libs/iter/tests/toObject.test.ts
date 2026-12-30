import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { toObject } from '../src/toObject'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const named: ['name' | 'age', string | number][]
declare const numbered: [number, string][]
declare const readonlyPairs: readonly (readonly ['a' | 'b', number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const anything: any
declare const generator: Generator<[string, number]>

describe(toObject.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        toObject([
          ['a', 1],
          ['b', 2],
        ]),
        { a: 1, b: 2 },
        'pairs'
      )
      assert.deepStrictEqual(toObject(new Map([['a', 1]])), { a: 1 }, 'a Map')
    }).not.toThrow()
  })
  it('should give an object of the pairs, a later key over an earlier one', () => {
    function* pairs(): Generator<[string, number]> {
      yield ['a', 1]
      yield ['b', 2]
      yield ['a', 3]
    }
    expect(toObject(pairs())).toEqual({ a: 3, b: 2 })
    expect(Object.keys(toObject(pairs()))).toEqual(['a', 'b'])
  })
  it('should keep an own __proto__ key as an own key', () => {
    const result = toObject([['__proto__', { polluted: true }]])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should keep a symbol key, and make any other key its string', () => {
    const symbol = Symbol('s')
    const result = toObject([
      [symbol, 1],
      [2, 'two'],
      [true, 'yes'],
    ] as [PropertyKey, unknown][]) as Record<PropertyKey, unknown>
    expect(result[symbol]).toBe(1)
    expect(Object.keys(result)).toEqual(['2', 'true'])
    expect(result['2']).toBe('two')
  })
  it('should say what is wrong with what is no iterable', () => {
    expect(() => {
      // @ts-expect-error null is no iterable
      toObject(null)
    }).toThrow(new TypeError('toObject takes an iterable, not null: for none, give an empty one.'))
    expect(() => {
      // @ts-expect-error a Promise is to be awaited first
      toObject(Promise.resolve([]))
    }).toThrow(new TypeError('toObject takes an iterable, not a Promise: await it first.'))
  })

  it('should handle an empty input', () => {
    expect(toObject([])).toEqual({})
  })

  it('should not say that a literal key is there', () => {
    const ages = new Map<'ann' | 'bo', number>([['bo', 7]])
    const result = toObject(ages)
    expect(result.ann).toBeUndefined()
    expectTypeOf(result).toEqualTypeOf<{ ann?: number; bo?: number }>()
  })
  it('should give each key the type of its value', () => {
    const result = toObject([
      ['a', 1],
      ['b', 'x'],
    ])
    expect(result).toEqual({ a: 1, b: 'x' })
    expectTypeOf(result).toEqualTypeOf<{ a?: number; b?: string }>()
    const constant = toObject([
      ['a', 1],
      ['b', 'x'],
      ['a', true],
    ] as const)
    expect(constant).toEqual({ a: true, b: 'x' })
    expectTypeOf(constant).toEqualTypeOf<{ a?: 1 | true; b?: 'x' }>()
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(toObject(pairs)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObject(named)).toEqualTypeOf<{ name?: string | number; age?: string | number }>()
        expectTypeOf(toObject(numbered)).toEqualTypeOf<Record<number, string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(toObject(readonlyPairs)).toEqualTypeOf<{ a?: number; b?: number }>()
        expectTypeOf(toObject(map)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObject(Object.entries(record))).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObject(generator)).toEqualTypeOf<Record<string, number>>()
      })
    })

    it('should keep a symbol key, and make a key that is no property key a string', () => {
      typeOnly(() => {
        expectTypeOf(toObject(new Map<symbol, number>())).toEqualTypeOf<Record<symbol, number>>()
        expectTypeOf(toObject(new Map<{ x: number }, number>())).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObject([[true, 'yes']])).toEqualTypeOf<Record<string, string>>()
      })
    })

    it('should give values of any for any', () => {
      typeOnly(() => {
        expectTypeOf(toObject(anything).a).toBeAny()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        toObject([1, 2])
        // @ts-expect-error a number is not iterable
        toObject(1)
      })
    })
  })
})
