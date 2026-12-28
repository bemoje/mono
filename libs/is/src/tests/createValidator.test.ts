import assert from 'node:assert'
import { createValidator } from '../createValidator'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import type { TChar } from '@bemoje/types/TChar'

function isString(input: unknown): input is string {
  return typeof input === 'string'
}

function isEven(input: number): boolean {
  return input % 2 === 0
}

function isChar<T extends string>(input: T): input is TChar<T> {
  return input.length === 1
}

describe(createValidator.name, () => {
  const validator = createValidator(isString)
  const anything: unknown = 'bob'

  it('examples', () => {
    expect(() => {
      const isNumber = createValidator(function isNumber(input) {
        return typeof input === 'number'
      })

      assert.deepStrictEqual(isNumber(23), true, 'call')
      assert.deepStrictEqual(isNumber.valid('bob'), false, 'valid')
      assert.deepStrictEqual(isNumber.guard(23), true, 'guard')
      assert.deepStrictEqual(isNumber.error(23), undefined, 'error of valid')
      assert.deepStrictEqual(isNumber.error('bob')?.message, 'Expected: isNumber. Got: bob.', 'error of invalid')
      assert.deepStrictEqual(isNumber.ensure(23), 23, 'ensure')
      assert.throws(() => {
        return isNumber.ensure('bob')
      }, TypeError)

      // an input of another type than unknown
      const isSingle = createValidator(isChar)
      assert.deepStrictEqual(isSingle('a'), true, 'typed input')
      assert.deepStrictEqual(isSingle.error('ab')?.message, 'Expected: isChar. Got: ab.', 'typed error')
    }).not.toThrow()
  })

  describe('the validator', () => {
    it('should validate as the predicate does', () => {
      expect(validator('bob')).toBe(true)
      expect(validator(23)).toBe(false)
    })

    it('should have the name of the predicate', () => {
      expect(validator.name).toBe('isString')
    })

    it('should leave the predicate as it was', () => {
      expect(validator).not.toBe(isString)
      expect(Object.getPrototypeOf(isString)).toBe(Function.prototype)
      expect(Object.keys(isString)).toStrictEqual([])
    })

    it('should take a predicate that is native code', () => {
      const isArray = createValidator(Array.isArray)
      expect(isArray([])).toBe(true)
      expect(isArray.error('bob')?.message).toBe('Expected: isArray. Got: bob.')
      expect(Array.isArray).not.toHaveProperty('ensure')
    })

    it('should take a predicate written as a method', () => {
      const predicates = {
        isNumber(input: unknown): boolean {
          return typeof input === 'number'
        },
      }
      expect(createValidator(predicates.isNumber)(23)).toBe(true)
    })

    it('should throw for a predicate without a name', () => {
      expect(() => {
        return createValidator((input) => {
          return typeof input === 'string'
        })
      }).toThrow(new TypeError('Predicate function must be a named function.'))
    })

    it('should not narrow the type of the input', () => {
      if (validator(anything)) {
        expectTypeOf(anything).toBeUnknown()
      }
    })
  })

  describe('the type of the input', () => {
    it('should be unknown for a predicate written with no type for it', () => {
      const untyped = createValidator(function isNumber(input) {
        return typeof input === 'number'
      })

      expectTypeOf(untyped.valid).parameter(0).toBeUnknown()
      expectTypeOf(untyped.error).parameter(0).toBeUnknown()
      expectTypeOf(untyped.ensure<unknown>).returns.toEqualTypeOf<number>()
    })

    it('should be that of the predicate, also for the got option', () => {
      const even = createValidator(isEven, {
        got: (input) => {
          return input.toFixed(1)
        },
      })

      expectTypeOf(even).parameter(0).toBeNumber()
      expectTypeOf(even.valid).parameter(0).toBeNumber()
      expectTypeOf(even.error).parameter(0).toBeNumber()
      expect(even.error(3)?.message).toBe('Expected: isEven. Got: 3.0.')
      // @ts-expect-error a string is no number
      expect(even.valid('bob')).toBe(false)
    })

    it('should follow a guard with a type parameter', () => {
      const single = createValidator(isChar)
      const text = 'a' as string

      expectTypeOf(single.ensure('a')).toEqualTypeOf<'a'>()
      expectTypeOf(single.ensure(text)).toEqualTypeOf<string>()
      expectTypeOf(single.ensure<'ab'>).returns.toBeNever()
      if (single.guard(text)) {
        expectTypeOf(text).toEqualTypeOf<string>()
      }
    })
  })

  describe('valid', () => {
    it('should tell whether the input is valid', () => {
      expect(validator.valid('bob')).toBe(true)
      expect(validator.valid(23)).toBe(false)
    })

    it('should not narrow the type of the input', () => {
      if (validator.valid(anything)) {
        expectTypeOf(anything).toBeUnknown()
      }
    })
  })

  describe('guard', () => {
    it('should tell whether the input is valid', () => {
      expect(validator.guard('bob')).toBe(true)
      expect(validator.guard(23)).toBe(false)
    })

    it('should narrow the type of the input', () => {
      if (validator.guard(anything)) {
        expectTypeOf(anything).toEqualTypeOf<string>()
      }
    })
  })

  describe('error', () => {
    it('should return undefined for a valid input', () => {
      expect(validator.error('bob')).toBeUndefined()
    })

    it('should return a TypeError of what was expected and got', () => {
      expect(validator.error(23)).toStrictEqual(new TypeError('Expected: isString. Got: 23.'))
    })

    it('should not check an input that is said to be valid or not', () => {
      let calls = 0
      const counting = createValidator(function isCounted(input: unknown) {
        calls++
        return input === input
      })

      expect(counting.error(23, true)).toBeUndefined()
      expect(counting.error('bob', false)).toStrictEqual(new TypeError('Expected: isCounted. Got: bob.'))
      expect(calls).toBe(0)
    })

    it('should be typed by whether the input is said to be valid', () => {
      expectTypeOf(validator.error(23)).toEqualTypeOf<TypeError | undefined>()
      expectTypeOf(validator.error(23, true)).toEqualTypeOf<undefined>()
      expectTypeOf(validator.error(23, false)).toEqualTypeOf<TypeError>()
    })

    describe('what was got', () => {
      it('should be the name of the class of an object', () => {
        expect(validator.error(new Map())?.message).toBe('Expected: isString. Got: Map.')
      })

      it('should be object for an object without a class', () => {
        expect(validator.error(Object.create(null))?.message).toBe('Expected: isString. Got: object.')
        expect(validator.error({ constructor: undefined })?.message).toBe('Expected: isString. Got: object.')
      })

      it('should be the first 15 characters of the text of any other value', () => {
        expect(validator.error(null)?.message).toBe('Expected: isString. Got: null.')
        expect(validator.error(12345678901234567890n)?.message).toBe('Expected: isString. Got: 123456789012345.')
      })

      it('should be what the got option returns', () => {
        const typed = createValidator(isString, {
          got: (input) => {
            return typeof input
          },
        })
        expect(typed.error(23)?.message).toBe('Expected: isString. Got: number.')
      })
    })
  })

  describe('ensure', () => {
    it('should return a valid input, typed as the predicate guards it', () => {
      const ensured = validator.ensure(anything)
      expect(ensured).toBe('bob')
      expectTypeOf(ensured).toEqualTypeOf<string>()
    })

    it('should return a valid input of a predicate that is no guard in the type given', () => {
      const even = createValidator(isEven)
      const ensured = even.ensure(2)
      expect(ensured).toBe(2)
      expectTypeOf(ensured).toEqualTypeOf<2>()
    })

    it('should throw the TypeError for an invalid input', () => {
      expect(() => {
        return validator.ensure(23)
      }).toThrow(new TypeError('Expected: isString. Got: 23.'))
    })
  })
})
