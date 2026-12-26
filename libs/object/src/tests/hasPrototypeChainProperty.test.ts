import { describe } from 'vitest'
import { expect } from 'vitest'
import { hasPrototypeChainProperty } from '../hasPrototypeChainProperty'
import { it } from 'vitest'

describe(hasPrototypeChainProperty.name, () => {
  class Base {
    static inheritedStatic = 1
    inherited(): void {}
  }
  class Child extends Base {
    own = 1
    method(): void {}
  }

  it('should find a method of the class of the object', () => {
    expect(hasPrototypeChainProperty(new Child(), 'method')).toBe(true)
  })

  it('should find a method of a superclass', () => {
    expect(hasPrototypeChainProperty(new Child(), 'inherited')).toBe(true)
  })

  it('should find a property of Object.prototype', () => {
    expect(hasPrototypeChainProperty({}, 'toString')).toBe(true)
    expect(hasPrototypeChainProperty(new Child(), 'toString')).toBe(true)
  })

  it('should find a property of a prototype that is a plain object', () => {
    expect(hasPrototypeChainProperty(Object.create({ a: 1 }), 'a')).toBe(true)
  })

  it('should search the prototype chain of a class, not of its instances', () => {
    expect(hasPrototypeChainProperty(Child, 'inheritedStatic')).toBe(true)
    expect(hasPrototypeChainProperty(Child, 'call')).toBe(true)
    expect(hasPrototypeChainProperty(Child, 'inherited')).toBe(false)
  })

  it('should not count a property of the object itself', () => {
    expect(hasPrototypeChainProperty(Child.prototype, 'method')).toBe(false)
    expect(hasPrototypeChainProperty(Child.prototype, 'inherited')).toBe(true)
    expect(hasPrototypeChainProperty(new Child(), 'own')).toBe(false)
    expect(hasPrototypeChainProperty({ own: 1 }, 'own')).toBe(false)
  })

  it('should return false for an object without a prototype', () => {
    const bare = Object.assign(Object.create(null), { own: 1 })
    expect(hasPrototypeChainProperty(bare, 'own')).toBe(false)
    expect(hasPrototypeChainProperty(bare, 'toString')).toBe(false)
  })

  it('should return false for a key that is nowhere', () => {
    expect(hasPrototypeChainProperty(new Child(), 'missing')).toBe(false)
    expect(hasPrototypeChainProperty(new Child(), Symbol('missing'))).toBe(false)
  })
})
