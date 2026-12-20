import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { toObject } from '../toObject'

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
  it('should handle an empty input', () => {
    expect(toObject([])).toEqual({})
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(toObject(pairs)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObject(named)).toEqualTypeOf<Record<'name' | 'age', string | number>>()
        expectTypeOf(toObject(numbered)).toEqualTypeOf<Record<string, string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(toObject(readonlyPairs)).toEqualTypeOf<Record<'a' | 'b', number>>()
        expectTypeOf(toObject(map)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObject(Object.entries(record))).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObject(generator)).toEqualTypeOf<Record<string, number>>()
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
