import type { Constructor } from 'type-fest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isConstructor } from '../src/isConstructor'
import { it } from 'vitest'

describe(isConstructor.name, () => {
  describe('true', () => {
    it('class constructor', () => {
      class C {}
      expect(isConstructor(C)).toBe(true)

      abstract class A {}
      expect(isConstructor(A)).toBe(true)
    })

    it('new Function()', () => {
      expect(isConstructor(new Function())).toBe(true)
    })

    it('built-in constructors', () => {
      expect(isConstructor(Function)).toBe(true)
      expect(isConstructor(Array)).toBe(true)
    })

    it('named function', () => {
      expect(isConstructor(function () {})).toBe(true)
    })
  })

  describe('false', () => {
    it('arrow function', () => {
      expect(isConstructor(() => {})).toBe(false)
    })

    it('prototype objects', () => {
      expect(isConstructor(Function.prototype)).toBe(false)
      expect(isConstructor(Array.prototype)).toBe(false)
    })

    it('bound constructors', function () {
      const clazz = { method() {} }
      clazz.method = clazz.method.bind(clazz)
      expect(isConstructor(clazz.method)).toBe(false)
    })

    it('function with prototype not being a prototype-object', () => {
      function Test() {
        //
      }
      Test.prototype = {}
      expect(isConstructor(Test)).toBe(false)
    })

    it('primitives', () => {
      expect(isConstructor(null)).toBe(false)
      expect(isConstructor(undefined)).toBe(false)
      expect(isConstructor(1)).toBe(false)
      expect(isConstructor('string')).toBe(false)
      expect(isConstructor(false)).toBe(false)
    })
  })

  describe('type', () => {
    it('should narrow to a class that can be constructed', () => {
      const value: unknown = class Dog {
        name = 'Rex'
      }
      expect.assertions(1)
      if (isConstructor(value)) {
        expectTypeOf(value).toEqualTypeOf<Constructor<object>>()
        expect(new value()).toEqual({ name: 'Rex' })
      }
    })

    it('should leave the type of a known class as it is', () => {
      if (isConstructor(Date)) {
        expectTypeOf(Date).toEqualTypeOf<DateConstructor>()
      }
    })
  })
})
