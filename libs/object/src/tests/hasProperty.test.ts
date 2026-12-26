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
  }

  it('should find a property of the object itself', () => {
    expect(hasProperty(new Child(), 'own')).toBe(true)
    expect(hasProperty({ own: undefined }, 'own')).toBe(true)
  })

  it('should find a property of the prototype chain', () => {
    expect(hasProperty(new Child(), 'inherited')).toBe(true)
    expect(hasProperty({}, 'toString')).toBe(true)
  })

  it('should return false for a key that is nowhere', () => {
    expect(hasProperty(new Child(), 'missing')).toBe(false)
    expect(hasProperty({}, Symbol('missing'))).toBe(false)
  })
})
