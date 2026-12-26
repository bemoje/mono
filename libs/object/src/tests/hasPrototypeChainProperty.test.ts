import { describe } from 'vitest'
import { expect } from 'vitest'
import { hasPrototypeChainProperty } from '../hasPrototypeChainProperty'
import { it } from 'vitest'

describe(hasPrototypeChainProperty.name, () => {
  class Base {
    inherited(): void {}
  }
  class Child extends Base {
    own = 1
  }

  it('should find a method of a superclass', () => {
    expect(hasPrototypeChainProperty(new Child(), 'inherited')).toBe(true)
  })

  it('should find a property of Object.prototype', () => {
    expect(hasPrototypeChainProperty({}, 'toString')).toBe(true)
    expect(hasPrototypeChainProperty(new Child(), 'toString')).toBe(true)
  })

  it('should not count a property of the object itself', () => {
    expect(hasPrototypeChainProperty(new Child(), 'own')).toBe(false)
    expect(hasPrototypeChainProperty({ own: 1 }, 'own')).toBe(false)
  })

  it('should return false for a key that is nowhere', () => {
    expect(hasPrototypeChainProperty(new Child(), 'missing')).toBe(false)
    expect(hasPrototypeChainProperty(new Child(), Symbol('missing'))).toBe(false)
  })
})
