import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getOwnProperty } from '../src/getOwnProperty'
import { it } from 'vitest'

describe(getOwnProperty.name, () => {
  const obj = { age: 30 }
  const func = function a() {}

  it('should return the value if the object has the specified own property', () => {
    expect(getOwnProperty(obj, 'age')).toBe(30)
  })

  it('should return undefined if the object does not have the specified own property', () => {
    expect(getOwnProperty(obj, 'unknown')).toBeUndefined()
    expect(getOwnProperty(func, 'unknown')).toBeUndefined()
  })

  it('should return undefined if the property is not an own, but prototype property', () => {
    expect(obj.toString).toBeDefined()
    expect(getOwnProperty(func, 'toString')).toBeUndefined()

    expect(func.toString).toBeDefined()
    expect(getOwnProperty(obj, 'toString')).toBeUndefined()
    expect(getOwnProperty(obj, '__proto__')).toBeUndefined()
  })

  it('should find an own __proto__ key, a symbol and a getter', () => {
    const sym = Symbol('s')
    expect(getOwnProperty(JSON.parse('{"__proto__":5}') as object, '__proto__')).toBe(5)
    expect(getOwnProperty({ [sym]: 1 }, sym)).toBe(1)
    const withGetter = {
      n: 2,
      get double() {
        return this.n * 2
      },
    }
    expect(getOwnProperty(withGetter, 'double')).toBe(4)
  })

  describe('type', () => {
    it('should be that of the value of a known key', () => {
      const mixed = { a: 1, b: 'x' }
      expectTypeOf(getOwnProperty(mixed, 'a')).toEqualTypeOf<number | undefined>()
      expectTypeOf(getOwnProperty(mixed, 'b')).toEqualTypeOf<string | undefined>()
    })

    it('should be that of any value for a key that may not be there', () => {
      const mixed = { a: 1, b: 'x' }
      const key: string = 'a'
      expectTypeOf(getOwnProperty(mixed, key)).toEqualTypeOf<number | string | undefined>()
      const counts: Record<string, number> = {}
      expectTypeOf(getOwnProperty(counts, key)).toEqualTypeOf<number | undefined>()
    })

    it('should be unknown for an object with no known key', () => {
      const wide: object = { a: 1 }
      expectTypeOf(getOwnProperty(wide, 'a')).toEqualTypeOf<unknown>()
    })
  })
})
