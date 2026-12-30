import { bindArgs } from '../src/bindArgs'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(bindArgs.name, () => {
  // Helper function for testing
  function testFn(a: number, b: string, c: boolean) {
    return [a, b, c] as const
  }

  it('should bind argument at index 0', () => {
    const boundFn = bindArgs(testFn, { 0: 999 })
    const result = boundFn('str', true)
    expect(result).toEqual([999, 'str', true])
  })

  it('should bind argument at index 1', () => {
    const boundFn = bindArgs(testFn, { 1: 'str' })
    const result = boundFn(999, true)
    expect(result).toEqual([999, 'str', true])
  })

  it('should bind argument at index 2', () => {
    const boundFn = bindArgs(testFn, { 2: true })
    const result = boundFn(999, 'str')
    expect(result).toEqual([999, 'str', true])
  })

  it('should bind all arguments', () => {
    const boundFn = bindArgs(testFn, { 0: 999, 1: 'str', 2: true })
    const result = boundFn()
    expect(result).toEqual([999, 'str', true])
  })

  it('should bind all arguments in different order', () => {
    const boundFn = bindArgs(testFn, { 1: 'str', 2: true, 0: 999 })
    const result = boundFn()
    expect(result).toEqual([999, 'str', true])
  })

  it('should bind multiple arguments and accept remaining ones', () => {
    const boundFn = bindArgs(testFn, { 2: true, 0: 999 })
    const result = boundFn('str')
    expect(result).toEqual([999, 'str', true])
  })

  it('should handle functions with different return types', () => {
    function mathFn(x: number, y: number, z: number): number {
      return x + y + z
    }

    const boundMathFn = bindArgs(mathFn, { 1: 10 })
    const result = boundMathFn(5, 15)
    expect(result).toBe(30)
  })

  it('should handle functions with no bound arguments', () => {
    const boundFn = bindArgs(testFn, {})
    const result = boundFn(123, 'hello', false)
    expect(result).toEqual([123, 'hello', false])
  })

  describe('what the bound function is called with', () => {
    const all = (...args: number[]) => {
      return args
    }

    it('should hand on optional and rest arguments', () => {
      const bound = bindArgs(
        (a: number, b = 2, ...rest: number[]) => {
          return [a, b, ...rest]
        },
        { 0: 1 }
      )
      expect(bound()).toEqual([1, 2])
      expect(bound(3, 4, 5)).toEqual([1, 3, 4, 5])
    })

    it('should keep each bound value at its index, whatever is given', () => {
      const bound = bindArgs(all, { 1: 10, 3: 30 })
      expect(bound()).toEqual([undefined, 10, undefined, 30])
      expect(bound(0, 2, 4)).toEqual([0, 10, 2, 30, 4])
    })

    it('should be the same at every call', () => {
      const bound = bindArgs(all, { 0: 1 })
      expect(bound(2)).toEqual([1, 2])
      expect(bound(2)).toEqual([1, 2])
    })

    it('should hand on its this', () => {
      const bound = bindArgs(
        function (this: string, a: string, b: string) {
          return this + a + b
        },
        { 0: 'b', 1: 'c' }
      )
      expectTypeOf(bound).toEqualTypeOf<(this: string) => string>()
      expectTypeOf(bound).thisParameter.toBeString()
      expect(bound.call('a')).toBe('abc')
    })

    it('should have the length of the remaining parameters, and the name', () => {
      expect(bindArgs(testFn, { 0: 1, 2: true })).toHaveLength(1)
      expect(bindArgs(all, { 0: 1 })).toHaveLength(0)
      expect(bindArgs(testFn, { 0: 1 }).name).toBe('testFn')
    })
  })

  it('should throw for an index that is no whole number from 0', () => {
    for (const index of [-1, 0.5]) {
      expect(() => {
        return bindArgs(Math.max, { 0: 1, [index]: 2 })
      }).toThrow(new RangeError(`The index of an argument must be a whole number from 0, got ${index}.`))
    }
  })

  describe('type', () => {
    it('should be the function without the parameters', () => {
      type Returned = readonly [number, string, boolean]
      expectTypeOf(bindArgs(testFn, { 2: true, 0: 1 })).toEqualTypeOf<(b: string) => Returned>()
      expectTypeOf(bindArgs(testFn, {})).toEqualTypeOf<typeof testFn>()
    })

    it('should remove a parameter of a literal type', () => {
      const literal = (a: 'x', b: 1) => {
        return a + b
      }
      expectTypeOf(bindArgs(literal, { 0: 'x' })).toEqualTypeOf<(b: 1) => string>()
      expectTypeOf(bindArgs(literal, { 1: 1, 0: 'x' })).toEqualTypeOf<() => string>()
    })

    it('should type the parameters of a callback that is bound, and take an array', () => {
      const each = (values: number[], callback: (value: number) => string) => {
        return values.map(callback)
      }
      const bound = bindArgs(each, {
        0: [1],
        1: (value) => {
          expectTypeOf(value).toBeNumber()
          return value.toFixed(1)
        },
      })
      expectTypeOf(bound).toEqualTypeOf<() => string[]>()
      expect(bound()).toEqual(['1.0'])
    })

    it('should refuse a value of another type, and an index that is not there', () => {
      // @ts-expect-error a string for a number
      bindArgs(testFn, { 0: 'x' })
      // @ts-expect-error there is no such parameter
      bindArgs(testFn, { 3: 'x' })
      expect(() => {
        // @ts-expect-error no index
        return bindArgs(testFn, { a: 1 })
      }).toThrow('got a')
    })
  })
})
