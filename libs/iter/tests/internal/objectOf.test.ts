import { expect } from 'vitest'
import { describe } from 'vitest'
import { it } from 'vitest'
import { objectOf } from '../../src/internal/objectOf'

describe(objectOf.name, () => {
  it('should give an object of the pairs, a later key over an earlier one', () => {
    const result = objectOf([
      ['a', 1],
      ['b', 2],
      ['a', 3],
    ])
    expect(result).toEqual({ a: 3, b: 2 })
  })
  it('should keep an own __proto__ key as an own key and leave the prototype', () => {
    const result = objectOf([
      ['__proto__', 1],
      ['a', 2],
    ])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.keys(result)).toEqual(['__proto__', 'a'])
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toBe(1)
  })
  it('should take symbol keys', () => {
    const key = Symbol('key')
    expect(objectOf([[key, 1]])[key]).toBe(1)
  })
})
