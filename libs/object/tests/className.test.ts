import { className } from '../src/className'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(className.name, () => {
  it('should return the class name of a class instance', () => {
    class TestClass {}
    const instance = new TestClass()
    expect(className(instance)).toBe('TestClass')
  })

  it('should return the class name of an extended class instance', () => {
    class BaseClass {}
    class ExtendedClass extends BaseClass {}
    const instance = new ExtendedClass()
    expect(className(instance)).toBe('ExtendedClass')
  })

  it('should return "Object" for plain objects', () => {
    const obj = {}
    expect(className(obj)).toBe('Object')
  })

  it('should work with built-in objects', () => {
    expect(className(new Date())).toBe('Date')
    expect(className(new Map())).toBe('Map')
    expect(className(new Set())).toBe('Set')
    expect(className(new RegExp(''))).toBe('RegExp')
  })

  it('should work with arrays', () => {
    expect(className([])).toBe('Array')
  })

  it('should throw for an object that has no class', () => {
    expect(() => {
      return className(Object.create(null))
    }).toThrow(new TypeError('The object has no class.'))
  })

  it('should take the class from the prototype chain, not from a constructor property', () => {
    class TestClass {}
    class Other {}
    expect(className(Object.assign(new TestClass(), { constructor: Other }))).toBe('TestClass')
    expect(className({ constructor: 'a string' })).toBe('Object')
  })

  it('should give a class its class, and a prototype its own', () => {
    class TestClass {}
    expect(className(TestClass)).toBe('Function')
    expect(className(TestClass.prototype)).toBe('TestClass')
  })

  it('should take an object and return a string', () => {
    expectTypeOf(className).toEqualTypeOf<(target: object) => string>()
  })
})
