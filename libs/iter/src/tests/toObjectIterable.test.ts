import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { toObjectIterable } from '../toObjectIterable'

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

describe(toObjectIterable.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        toObjectIterable([
          ['a', 1],
          ['b', 2],
        ]),
        { a: 1, b: 2 },
        'pairs'
      )
      assert.deepStrictEqual(toObjectIterable(new Map([['a', 1]])), { a: 1 }, 'a Map')
    }).not.toThrow()
  })
  it('should give an object of the pairs, a later key over an earlier one', () => {
    function* pairs(): Generator<[string, number]> {
      yield ['a', 1]
      yield ['b', 2]
      yield ['a', 3]
    }
    expect(toObjectIterable(pairs())).toEqual({ a: 3, b: 2 })
    expect(Object.keys(toObjectIterable(pairs()))).toEqual(['a', 'b'])
  })
  it('should keep an own __proto__ key as an own key', () => {
    const result = toObjectIterable([['__proto__', { polluted: true }]])
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
  it('should keep a symbol key, and make any other key its string', () => {
    const symbol = Symbol('s')
    const result = toObjectIterable([
      [symbol, 1],
      [2, 'two'],
      [true, 'yes'],
    ] as [PropertyKey, unknown][]) as Record<PropertyKey, unknown>
    expect(result[symbol]).toBe(1)
    expect(Object.keys(result)).toEqual(['2', 'true'])
    expect(result['2']).toBe('two')
  })
  it('should handle an empty input', () => {
    expect(toObjectIterable([])).toEqual({})
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(toObjectIterable(pairs)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObjectIterable(named)).toEqualTypeOf<Record<'name' | 'age', string | number>>()
        expectTypeOf(toObjectIterable(numbered)).toEqualTypeOf<Record<string, string>>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(toObjectIterable(readonlyPairs)).toEqualTypeOf<Record<'a' | 'b', number>>()
        expectTypeOf(toObjectIterable(map)).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObjectIterable(Object.entries(record))).toEqualTypeOf<Record<string, number>>()
        expectTypeOf(toObjectIterable(generator)).toEqualTypeOf<Record<string, number>>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        toObjectIterable([1, 2])
        // @ts-expect-error a number is not iterable
        toObjectIterable(1)
      })
    })
  })
})
