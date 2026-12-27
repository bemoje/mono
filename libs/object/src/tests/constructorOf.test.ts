import type { Constructor } from 'type-fest'
import { constructorOf } from '../constructorOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(constructorOf.name, () => {
  it('should return the constructor of a given object', () => {
    class TestClass {}
    const instance = new TestClass()
    const constructor: Constructor<TestClass> = constructorOf(instance)
    expect(constructor.name).toBe('TestClass')
  })

  it('should return the constructor of a string', () => {
    expect(constructorOf('hello')).toBe(String)
  })

  it('should return the constructor of a number', () => {
    expect(constructorOf(42)).toBe(Number)
  })

  it('should return the constructor of a boolean', () => {
    expect(constructorOf(true)).toBe(Boolean)
  })

  it('should return the constructor of an object', () => {
    expect(constructorOf({})).toBe(Object)
  })

  it('should return the constructor of an empty string, zero and false', () => {
    expect(constructorOf('')).toBe(String)
    expect(constructorOf(0)).toBe(Number)
    expect(constructorOf(false)).toBe(Boolean)
  })

  it('should throw for what has no class', () => {
    const noClass = new TypeError('The object has no class')
    expect(() => {
      return constructorOf(Object.create(null))
    }).toThrow(noClass)
    expect(() => {
      return constructorOf(null)
    }).toThrow(noClass)
    expect(() => {
      return constructorOf(undefined)
    }).toThrow(noClass)
  })

  it('should take the class from the prototype chain, not from a constructor property', () => {
    class TestClass {}
    class Other {}
    expect(constructorOf(Object.assign(new TestClass(), { constructor: Other }))).toBe(TestClass)
    expect(constructorOf({ constructor: Other })).toBe(Object)
  })

  it('should give a class its class, and a prototype its own', () => {
    class Parent {}
    class Child extends Parent {}
    expect(constructorOf(Child)).toBe(Function)
    expect(constructorOf(Child.prototype)).toBe(Child)
    expect(constructorOf(Object.prototype)).toBe(Object)
  })
})
