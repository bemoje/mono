import assert from 'assert'
import { defineGetter } from '../src/defineGetter'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(defineGetter.name, () => {
  it('examples', () => {
    expect(() => {
      const obj: any = {}

      // Basic getter definition
      defineGetter(obj, 'value', () => {
        return 42
      })
      assert.strictEqual(obj.value, 42)

      // Getter with custom descriptor options
      defineGetter(
        obj,
        'computed',
        () => {
          return 'hello'
        },
        { enumerable: true }
      )
      assert.strictEqual(obj.computed, 'hello')
      assert.strictEqual(Object.propertyIsEnumerable.call(obj, 'computed'), true)

      // Getter that can be reconfigured
      defineGetter(
        obj,
        'dynamic',
        () => {
          return 'initial'
        },
        { configurable: true }
      )
      defineGetter(obj, 'dynamic', () => {
        return 'updated'
      })
      assert.strictEqual(obj.dynamic, 'updated')
    }).not.toThrow()
  })

  describe('basic functionality', () => {
    it('should define a getter property on an object', () => {
      const obj: any = {}
      let called = false

      defineGetter(obj, 'test', () => {
        called = true
        return 'getter-result'
      })

      expect(obj.test).toBe('getter-result')
      expect(called).toBe(true)
    })

    it('should return the modified object', () => {
      const obj: any = {}
      const result = defineGetter(obj, 'prop', () => {
        return 'value'
      })

      expect(result).toBe(obj)
    })

    it('should work with symbol keys', () => {
      const obj: any = {}
      const sym = Symbol('test')

      defineGetter(obj, sym, () => {
        return 'symbol-value'
      })

      expect(obj[sym]).toBe('symbol-value')
    })

    it('should work with number keys', () => {
      const obj: any = {}

      defineGetter(obj, 42, () => {
        return 'number-key'
      })

      expect(obj[42]).toBe('number-key')
    })
  })

  describe('descriptor handling', () => {
    it('should use default descriptor options', () => {
      const obj: any = {}
      defineGetter(obj, 'prop', () => {
        return 'value'
      })

      const descriptor = Object.getOwnPropertyDescriptor(obj, 'prop')

      expect(descriptor).toMatchObject({
        configurable: true,
        enumerable: false,
        get: expect.any(Function),
        set: undefined,
      })
    })

    it('should allow overriding descriptor options', () => {
      const obj: any = {}

      defineGetter(
        obj,
        'prop',
        () => {
          return 'value'
        },
        { enumerable: true, configurable: false }
      )

      const descriptor = Object.getOwnPropertyDescriptor(obj, 'prop')

      expect(descriptor).toMatchObject({
        configurable: false,
        enumerable: true,
        get: expect.any(Function),
        set: undefined,
      })
    })
  })

  describe('getter execution', () => {
    it('should call getter function each time property is accessed', () => {
      const obj: any = {}
      let callCount = 0

      defineGetter(obj, 'counter', () => {
        return ++callCount
      })

      expect(obj.counter).toBe(1)
      expect(obj.counter).toBe(2)
      expect(obj.counter).toBe(3)
    })

    it('should maintain getter context', () => {
      const obj: any = { name: 'test-object' }

      defineGetter(obj, 'selfName', function (this: any) {
        return this.name
      })

      expect(obj.selfName).toBe('test-object')
    })
  })

  describe('edge cases', () => {
    it('should work with existing objects that have properties', () => {
      const obj: any = { existing: 'prop' }

      defineGetter(obj, 'getter', () => {
        return 'new-prop'
      })

      expect(obj.existing).toBe('prop')
      expect(obj.getter).toBe('new-prop')
    })

    it('should work with class instances', () => {
      class TestClass {
        constructor(public value: string) {}
      }

      const instance: any = new TestClass('instance-value')
      defineGetter(instance, 'computed', () => {
        return `computed-${instance.value}`
      })

      expect(instance.computed).toBe('computed-instance-value')
    })

    it('should handle getter that throws', () => {
      const obj: any = {}

      defineGetter(obj, 'throwing', () => {
        throw new Error('getter error')
      })

      expect(() => {
        return obj.throwing
      }).toThrow('getter error')
    })
  })

  it('should keep a setter that is there', () => {
    const obj: any = { n: 1 }
    Object.defineProperty(obj, 'value', {
      configurable: true,
      set(value: number) {
        this.n = value
      },
    })
    defineGetter(obj, 'value', () => {
      return obj.n
    })
    obj.value = 5
    expect(obj.value).toBe(5)
  })

  describe('type', () => {
    it('should type `this` as the object, and return it as it is typed', () => {
      const result = defineGetter({ n: 2 }, 'double', function () {
        expectTypeOf(this).toEqualTypeOf<{ n: number }>()
        return this.n * 2
      })
      expectTypeOf(result).toEqualTypeOf<{ n: number }>()
      expect(Reflect.get(result, 'double')).toBe(4)
    })

    it('should not take `writable`, which an accessor has not', () => {
      expect(() => {
        // @ts-expect-error no attribute of an accessor
        defineGetter({}, 'a', () => {}, { writable: true })
      }).toThrow(TypeError)
    })
  })
})
