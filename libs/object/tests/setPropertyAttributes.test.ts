import type { PropertyAttributes } from '../src/types/PropertyAttributes'
import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { setPropertyAttributes } from '../src/setPropertyAttributes'

describe(setPropertyAttributes.name, () => {
  it('examples', () => {
    expect(() => {
      const user = { name: 'Ann', password: 'x' }
      setPropertyAttributes(user, ['password'], { enumerable: false })
      assert.deepStrictEqual(Object.keys(user), ['name'])
      assert.strictEqual(user.password, 'x')
    }).not.toThrow()
  })

  it('should set the attributes of each key, and return the object', () => {
    const obj = { a: 1, b: 2, c: 3 }
    expect(setPropertyAttributes(obj, ['a', 'b'], { enumerable: false, writable: false })).toBe(obj)
    expect(Object.getOwnPropertyDescriptors(obj)).toEqual({
      a: { value: 1, configurable: true, enumerable: false, writable: false },
      b: { value: 2, configurable: true, enumerable: false, writable: false },
      c: { value: 3, configurable: true, enumerable: true, writable: true },
    })
  })

  it('should set an attribute back', () => {
    const obj = Object.defineProperty({ a: 1 }, 'a', { enumerable: false, writable: false })
    setPropertyAttributes(obj, ['a'], { enumerable: true, writable: true })
    obj.a = 2
    expect(Object.entries(obj)).toEqual([['a', 2]])
  })

  it('should lock a property that is made not configurable', () => {
    const obj = setPropertyAttributes({ a: 1 }, ['a'], { configurable: false })
    expect(() => {
      setPropertyAttributes(obj, ['a'], { enumerable: false })
    }).toThrow(TypeError)
  })

  it('should take a symbol, a number and an accessor', () => {
    const sym = Symbol('s')
    const obj = {
      [sym]: 1,
      7: 2,
      get double() {
        return 4
      },
    }
    setPropertyAttributes(obj, [sym, 7, 'double'], { enumerable: false })
    expect(Object.keys(obj)).toEqual([])
    expect([obj[sym], obj[7], obj.double]).toEqual([1, 2, 4])
  })

  it('should throw for a key that is not own, and set nothing', () => {
    const obj = { secret: 1 }
    expect(() => {
      setPropertyAttributes(obj, ['secret', 'secrte'], { enumerable: false })
    }).toThrow(new TypeError("The object has no own property 'secrte'."))
    expect(Reflect.ownKeys(obj)).toEqual(['secret'])
    expect(Object.keys(obj)).toEqual(['secret'])
  })

  it('should set nothing when a property that is not configurable does not take the change', () => {
    const obj = Object.defineProperty({ a: 1, locked: 2 }, 'locked', { configurable: false })
    expect(() => {
      setPropertyAttributes(obj, ['a', 'locked'], { enumerable: false })
    }).toThrow(new TypeError('Cannot redefine property: locked'))
    expect(Object.keys(obj)).toEqual(['a', 'locked'])
  })

  it('should make a property that is not configurable read-only, a change that it takes', () => {
    const obj = Object.defineProperty({ a: 1 }, 'a', { configurable: false })
    setPropertyAttributes(obj, ['a'], { writable: false })
    expect(Object.getOwnPropertyDescriptor(obj, 'a')?.writable).toBe(false)
  })

  it('should throw for an inherited member', () => {
    class A {
      m() {
        return 1
      }
    }
    const instance = new A()
    expect(() => {
      setPropertyAttributes(instance, ['m'], { enumerable: true })
    }).toThrow(TypeError)
    expect(instance.m()).toBe(1)
  })

  it('should throw for writable on an accessor, which stays as it is', () => {
    const obj = {
      get a() {
        return 1
      },
    }
    for (const writable of [true, false]) {
      expect(() => {
        setPropertyAttributes(obj, ['a'], { writable })
      }).toThrow(new TypeError("The property 'a' is an accessor: it cannot be writable or not."))
    }
    expect(obj.a).toBe(1)
  })

  it('should leave the value, and an attribute that is undefined, as they are', () => {
    const obj = { a: 1, b: 2 }
    const descriptorOfB: PropertyAttributes = Object.getOwnPropertyDescriptor(obj, 'b')!
    setPropertyAttributes(obj, ['a'], descriptorOfB)
    setPropertyAttributes(obj, ['a'], { enumerable: undefined, writable: undefined })
    expect(obj).toEqual({ a: 1, b: 2 })
    expect(Object.keys(obj)).toEqual(['a', 'b'])
  })

  it('should do nothing for no keys', () => {
    expect(setPropertyAttributes({ a: 1 }, [], { enumerable: false })).toEqual({ a: 1 })
  })

  it('should keep the type of the object, and take only the three attributes', () => {
    const obj = { a: 1 }
    expectTypeOf(setPropertyAttributes(obj, ['a'], { enumerable: true })).toEqualTypeOf<{ a: number }>()
    expectTypeOf<PropertyAttributes>().toEqualTypeOf<{
      configurable?: boolean
      enumerable?: boolean
      writable?: boolean
    }>()
    // @ts-expect-error a value is no attribute
    setPropertyAttributes(obj, ['a'], { value: 5 })
    expect(obj.a).toBe(1)
  })
})
