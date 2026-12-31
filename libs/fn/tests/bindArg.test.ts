import assert from 'assert'
import { bindArg } from '../src/bindArg'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(bindArg.name, () => {
  it('examples', () => {
    expect(() => {
      // Basic usage - bind second argument
      function greet(greeting: string, name: string, punctuation: string) {
        return `${greeting} ${name}${punctuation}`
      }

      const sayHelloTo = bindArg(greet, 0, 'Hello')
      const result = sayHelloTo('World', '!')

      assert.deepStrictEqual(result, 'Hello World!', 'basic binding')

      // Bind middle argument
      const greetWithComma = bindArg(greet, 2, ',')
      const result2 = greetWithComma('Hi', 'Alice')

      assert.deepStrictEqual(result2, 'Hi Alice,', 'middle argument binding')
    }).not.toThrow()
  })

  describe('argument binding at different positions', () => {
    function testFunction(a: number, b: string, c: boolean, d: symbol) {
      return { a, b, c, d }
    }

    it('should bind first argument', () => {
      const boundFn = bindArg(testFunction, 0, 42)
      const sym = Symbol('sym')
      const result = boundFn('test', true, sym)
      expect(result).toEqual({ a: 42, b: 'test', c: true, d: sym })
    })

    it('should bind second argument', () => {
      const boundFn = bindArg(testFunction, 1, 'bound')
      const sym = Symbol('test')
      const result = boundFn(10, false, sym)
      expect(result).toEqual({ a: 10, b: 'bound', c: false, d: sym })
    })

    it('should bind third argument', () => {
      const boundFn = bindArg(testFunction, 2, true)
      const sym = Symbol('end')
      const result = boundFn(5, 'hello', sym)
      expect(result).toEqual({ a: 5, b: 'hello', c: true, d: sym })
    })

    it('should bind last argument', () => {
      const sym = Symbol('bound')
      const boundFn = bindArg(testFunction, 3, sym)
      const result = boundFn(99, 'final', false)
      expect(result).toEqual({ a: 99, b: 'final', c: false, d: sym })
    })
  })

  describe('edge cases', () => {
    it('should work with functions that have only one argument', () => {
      function singleArg(x: number) {
        return x * 2
      }

      const boundFn = bindArg(singleArg, 0, 5)
      const result = boundFn()
      expect(result).toBe(10)
    })

    it('should preserve function name when possible', () => {
      function namedFunction(a: string, b: number) {
        return `${a}: ${b}`
      }

      const boundFn = bindArg(namedFunction, 0, 'test')
      expect(boundFn.name).toBe(namedFunction.name)
    })

    it('should work with different types of bound values', () => {
      function typeTest(obj: object, arr: unknown[], fn: () => string) {
        return { obj, arr, fn }
      }

      const testObj = { key: 'value' }
      const boundFn = bindArg(typeTest, 0, testObj)
      const testFn = () => {
        return 'test'
      }
      const result = boundFn([1, 2, 3], testFn)

      expect(result).toEqual({ obj: testObj, arr: [1, 2, 3], fn: testFn })
    })
  })

  describe('what the bound function is called with', () => {
    it('should keep the bound value at its index when an argument before it is not given', () => {
      const bound = bindArg(
        (a?: number, b?: string) => {
          return [a, b]
        },
        1,
        'x'
      )
      expect(bound()).toEqual([undefined, 'x'])
      expect(bound(1)).toEqual([1, 'x'])
    })

    it('should hand on its this', () => {
      const bound = bindArg(
        function (this: { factor: number }, a: number, b: number) {
          return this.factor * (a - b)
        },
        1,
        1
      )
      expectTypeOf(bound).toEqualTypeOf<(this: { factor: number }, a: number) => number>()
      expectTypeOf(bound).thisParameter.toEqualTypeOf<{ factor: number }>()
      expect(bound.call({ factor: 2 }, 4)).toBe(6)
    })

    it('should have the length of the remaining parameters', () => {
      const last = bindArg(
        (a: number, b = 2) => {
          return a + b
        },
        1,
        3
      )
      expect(last).toHaveLength(1)
      expect(last(1)).toBe(4)
      expect(bindArg(Math.max, 0, 1)).toHaveLength(1)
    })
  })

  it('should throw for an index that is no whole number from 0', () => {
    for (const index of [-1, 0.5, NaN]) {
      expect(() => {
        return bindArg(Math.max, index, 1)
      }).toThrow(new RangeError(`The index of an argument must be a whole number from 0, got ${index}.`))
    }
  })

  describe('type', () => {
    const repeat = (text: string, times: number, joiner?: string): string => {
      return Array.from({ length: times }).fill(text).join(joiner)
    }

    it('should be the function without the parameter', () => {
      expectTypeOf(bindArg(repeat, 0, 'x')).toEqualTypeOf<(times: number, joiner?: string) => string>()
      expectTypeOf(bindArg(repeat, 1, 2)).toEqualTypeOf<(text: string, joiner?: string) => string>()
    })

    it('should remove a parameter of a literal type', () => {
      const literal = (a: 'x', b: 1) => {
        return a + b
      }
      expectTypeOf(bindArg(literal, 0, 'x')).toEqualTypeOf<(b: 1) => string>()
    })

    it('should type the parameters of a callback that is bound', () => {
      const each = (values: number[], callback: (value: number) => string) => {
        return values.map(callback)
      }
      const bound = bindArg(each, 1, (value) => {
        expectTypeOf(value).toBeNumber()
        return value.toFixed(1)
      })
      expect(bound([1])).toEqual(['1.0'])
    })

    it('should refuse a value of another type than the parameter', () => {
      // @ts-expect-error a string for a number
      expect(bindArg(repeat, 1, 'not a number')).toHaveLength(2)
      // @ts-expect-error there is no such parameter
      expect(bindArg(repeat, 3, 'x')).toHaveLength(3)
    })

    it('should refuse an index of which the type does not say which it is', () => {
      const index = 0 as 0 | 1
      // @ts-expect-error it would leave out both parameters, where one is bound
      expect(bindArg(repeat, index, 'x')).toHaveLength(2)
    })

    it('should keep a parameter after a rest parameter, which may be the one that is bound', () => {
      const sum = (first: number, ...others: [...number[], label: string]) => {
        return [first, ...others].join(' ')
      }
      const bound = bindArg(sum, 0, 1)
      expectTypeOf(bound).parameters.toEqualTypeOf<[...number[], string]>()
      expect(bound(2, 'sum')).toBe('1 2 sum')
      expectTypeOf(bindArg(sum, 1, 2)).parameters.toEqualTypeOf<[number, ...(number | string)[]]>()
    })

    it('should take any function', () => {
      expectTypeOf(bindArg(repeat as any, 0, 1)).toEqualTypeOf<(...args: unknown[]) => any>()
      expectTypeOf(bindArg(Math.max, 0, 1)).toEqualTypeOf<(...values: number[]) => number>()
    })
  })
})
