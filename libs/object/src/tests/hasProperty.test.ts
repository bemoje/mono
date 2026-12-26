import { describe } from 'vitest'
import { expect } from 'vitest'
import { hasProperty } from '../hasProperty'
import { it } from 'vitest'

describe(hasProperty.name, () => {
  class Base {
    inherited(): void {}
  }
  class Child extends Base {
    own = 1
    method(): void {}
  }

  it('should find a property of the object itself', () => {
    expect(hasProperty(new Child(), 'own')).toBe(true)
    expect(hasProperty({ own: undefined }, 'own')).toBe(true)
  })

  it('should find a property of the prototype chain', () => {
    expect(hasProperty(new Child(), 'method')).toBe(true)
    expect(hasProperty(Object.create({ a: 1 }), 'a')).toBe(true)
    expect(hasProperty(new Child(), 'inherited')).toBe(true)
    expect(hasProperty({}, 'toString')).toBe(true)
  })

  it('should search an object without a prototype', () => {
    const bare = Object.assign(Object.create(null), { own: 1 })
    expect(hasProperty(bare, 'own')).toBe(true)
    expect(hasProperty(bare, 'toString')).toBe(false)
  })

  it('should return false for a key that is nowhere', () => {
    expect(hasProperty(new Child(), 'missing')).toBe(false)
    expect(hasProperty({}, Symbol('missing'))).toBe(false)
  })
})
