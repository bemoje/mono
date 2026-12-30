import type { Constructor } from 'type-fest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getSuperClass } from '../src/getSuperClass'
import { it } from 'vitest'

describe(getSuperClass.name, () => {
  class A {}
  class B extends A {}

  it('should return the immediate superclass of a class, a prototype and an instance', () => {
    expect(getSuperClass(B)).toBe(A)
    expect(getSuperClass(B.prototype)).toBe(A)
    expect(getSuperClass(new B())).toBe(A)
  })

  it('should return Object for a class with no explicit superclass', () => {
    expect(getSuperClass(A)).toBe(Object)
    expect(getSuperClass([])).toBe(Object)
  })

  it('should return undefined where there is no superclass', () => {
    class Rootless extends null {}
    expect(getSuperClass(Object)).toBeUndefined()
    expect(getSuperClass({})).toBeUndefined()
    expect(getSuperClass(Object.create(null))).toBeUndefined()
    expect(getSuperClass(Rootless)).toBeUndefined()
  })

  it('should be typed as a class that can be constructed, or undefined', () => {
    const superClass = getSuperClass(B)
    expectTypeOf(superClass).toEqualTypeOf<Constructor<object> | undefined>()
    expect(superClass && new superClass()).toBeInstanceOf(A)
  })
})
