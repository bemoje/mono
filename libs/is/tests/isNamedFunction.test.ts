import type { AnyFunction } from 'type-fest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isNamedFunction } from '../src/isNamedFunction'
import { it } from 'vitest'

describe(isNamedFunction.name, () => {
  describe('valid', () => {
    it('named function', () => {
      expect(isNamedFunction(function namedFunction() {})).toBe(true)
    })

    it('named arrow function', () => {
      const arrowFunction = () => {}
      expect(isNamedFunction(arrowFunction)).toBe(true)
    })

    it('constructor', () => {
      expect(isNamedFunction(class Class {})).toBe(true)
    })
  })

  describe('invalid', () => {
    it('unnamed arrow function', () => {
      expect(isNamedFunction(() => {})).toBe(false)
    })

    it('not a function', () => {
      expect(isNamedFunction(1)).toBe(false)
    })
  })

  it('should narrow to a function that can be called', () => {
    const value: unknown = function answer() {
      return 42
    }
    expect.assertions(1)
    if (isNamedFunction(value)) {
      expectTypeOf(value).toEqualTypeOf<AnyFunction>()
      expect(value()).toBe(42)
    }
  })
})
