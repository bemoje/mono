import assert from 'assert'
import { defineLazyProperty } from '../src/defineLazyProperty'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(defineLazyProperty.name, () => {
  it('examples', () => {
    expect(() => {
      const obj: any = {}

      // Basic lazy property
      let callCount = 0
      defineLazyProperty(obj, 'computed', () => {
        callCount++
        return 'expensive-computation'
      })

      // First access computes the value
      assert.strictEqual(obj.computed, 'expensive-computation')
      assert.strictEqual(callCount, 1)

      // Second access returns cached value
      assert.strictEqual(obj.computed, 'expensive-computation')
      assert.strictEqual(callCount, 1) // Still 1, not called again

      // Lazy property with descriptor options
      const cache: any = {}
      defineLazyProperty(
        cache,
        'data',
        () => {
          return { fetched: 'from-api' }
        },
        { enumerable: true }
      )
      assert.deepStrictEqual(cache.data, { fetched: 'from-api' })
      assert.strictEqual(Object.propertyIsEnumerable.call(cache, 'data'), true)
    }).not.toThrow()
  })

  describe('basic functionality', () => {
    it('should define a lazy property that evaluates on first access', () => {
      const obj: any = {}
      let executed = false

      defineLazyProperty(obj, 'lazy', () => {
        executed = true
        return 'computed-value'
      })

      expect(executed).toBe(false) // Not executed yet
      expect(obj.lazy).toBe('computed-value')
      expect(executed).toBe(true) // Now executed
    })

    it('should cache the result after first evaluation', () => {
      const obj: any = {}
      let callCount = 0

      defineLazyProperty(obj, 'cached', () => {
        callCount++
        return `call-${callCount}`
      })

      expect(obj.cached).toBe('call-1')
      expect(obj.cached).toBe('call-1') // Same value, not re-computed
      expect(callCount).toBe(1)
    })

    it('should return the modified object', () => {
      const obj: any = {}
      const result = defineLazyProperty(obj, 'prop', () => {
        return 'value'
      })

      expect(result).toBe(obj)
    })

    it('should work with symbol keys', () => {
      const obj: any = {}
      const sym = Symbol('lazy')
      let computed = false

      defineLazyProperty(obj, sym, () => {
        computed = true
        return 'symbol-value'
      })

      expect(computed).toBe(false)
      expect(obj[sym]).toBe('symbol-value')
      expect(computed).toBe(true)
    })
  })

  describe('caching behavior', () => {
    it('should replace getter with value after first access', () => {
      const obj: any = {}

      defineLazyProperty(obj, 'prop', () => {
        return 42
      })

      // Initially should have a getter
      let descriptor = Object.getOwnPropertyDescriptor(obj, 'prop')
      expect(descriptor?.get).toBeDefined()
      expect(descriptor?.value).toBeUndefined()

      // Access the property
      expect(obj.prop).toBe(42)

      // Should now have a value, not a getter
      descriptor = Object.getOwnPropertyDescriptor(obj, 'prop')
      expect(descriptor?.value).toBe(42)
      expect(descriptor?.get).toBeUndefined()
    })

    it('should handle different value types', () => {
      const obj: any = {}

      // String value
      defineLazyProperty(obj, 'str', () => {
        return 'string-value'
      })
      expect(obj.str).toBe('string-value')

      // Object value
      const objValue = { nested: true }
      defineLazyProperty(obj, 'obj', () => {
        return objValue
      })
      expect(obj.obj).toBe(objValue)

      // Function value
      const fnValue = () => {
        return 'function-result'
      }
      defineLazyProperty(obj, 'fn', () => {
        return fnValue
      })
      expect(obj.fn).toBe(fnValue)

      // Array value
      const arrValue = [1, 2, 3]
      defineLazyProperty(obj, 'arr', () => {
        return arrValue
      })
      expect(obj.arr).toBe(arrValue)
    })

    it('should handle null and undefined values', () => {
      const obj: any = {}

      defineLazyProperty(obj, 'nullProp', () => {
        return null
      })
      expect(obj.nullProp).toBe(null)

      defineLazyProperty(obj, 'undefinedProp', () => {
        return undefined
      })
      expect(obj.undefinedProp).toBe(undefined)
    })
  })

  describe('descriptor handling', () => {
    it('should use default descriptor options for lazy getter', () => {
      const obj: any = {}
      defineLazyProperty(obj, 'prop', () => {
        return 'value'
      })

      const descriptor = Object.getOwnPropertyDescriptor(obj, 'prop')

      expect(descriptor).toMatchObject({
        configurable: true,
        enumerable: false,
        get: expect.any(Function),
        set: expect.any(Function),
      })
    })

    it('should allow overriding descriptor options', () => {
      const obj: any = {}

      defineLazyProperty(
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
        set: expect.any(Function),
      })
    })
  })

  describe('context binding', () => {
    it('should maintain proper this context during evaluation', () => {
      const obj: any = {
        name: 'test-object',
        getValue() {
          return this.name
        },
      }

      defineLazyProperty(obj, 'computed', function (this: any) {
        return `computed-${this.name}`
      })

      expect(obj.computed).toBe('computed-test-object')
    })

    it('should work with class instances', () => {
      class TestClass {
        constructor(public value: string) {}

        getComputedValue() {
          return `computed-${this.value}`
        }
      }

      const instance: any = new TestClass('instance-value')

      defineLazyProperty(instance, 'lazy', function (this: TestClass) {
        return this.getComputedValue()
      })

      expect(instance.lazy).toBe('computed-instance-value')
    })
  })

  describe('edge cases', () => {
    it('should handle getter that throws on first call', () => {
      const obj: any = {}

      defineLazyProperty(obj, 'throwing', () => {
        throw new Error('computation failed')
      })

      expect(() => {
        return obj.throwing
      }).toThrow('computation failed')

      // Should still throw on subsequent accesses since caching failed
      expect(() => {
        return obj.throwing
      }).toThrow('computation failed')
    })

    it('should work with multiple lazy properties on same object', () => {
      const obj: any = {}
      let callCount1 = 0
      let callCount2 = 0

      defineLazyProperty(obj, 'lazy1', () => {
        callCount1++
        return 'value1'
      })

      defineLazyProperty(obj, 'lazy2', () => {
        callCount2++
        return 'value2'
      })

      expect(obj.lazy1).toBe('value1')
      expect(callCount1).toBe(1)
      expect(callCount2).toBe(0)

      expect(obj.lazy2).toBe('value2')
      expect(callCount1).toBe(1)
      expect(callCount2).toBe(1)

      // Both cached now
      expect(obj.lazy1).toBe('value1')
      expect(obj.lazy2).toBe('value2')
      expect(callCount1).toBe(1)
      expect(callCount2).toBe(1)
    })
  })

  describe('assigning', () => {
    it('should take a value before the first read, and not make one', () => {
      const obj: { x?: number } = {}
      let called = false
      defineLazyProperty(obj, 'x', () => {
        called = true
        return 1
      })
      obj.x = 5
      expect(obj.x).toBe(5)
      expect(called).toBe(false)
    })

    it('should take a value after the first read', () => {
      const obj: { x?: number } = {}
      defineLazyProperty(obj, 'x', () => {
        return 1
      })
      expect(obj.x).toBe(1)
      obj.x = 5
      expect(obj.x).toBe(5)
    })
  })

  describe('attributes', () => {
    it.each([
      { enumerable: false, keys: [] },
      { enumerable: true, keys: ['x'] },
    ])('should be the same after a read or an assignment: $enumerable', ({ enumerable, keys }) => {
      const make = () => {
        return 1
      }
      const read: { x?: number } = defineLazyProperty({}, 'x', make, { enumerable })
      expect(Object.keys(read)).toEqual(keys)
      expect(read.x).toBe(1)
      expect(Object.keys(read)).toEqual(keys)

      const assigned: { x?: number } = defineLazyProperty({}, 'x', make, { enumerable })
      assigned.x = 2
      expect(Object.keys(assigned)).toEqual(keys)
      expect(Object.getOwnPropertyDescriptor(assigned, 'x')).toEqual({
        configurable: true,
        enumerable,
        writable: true,
        value: 2,
      })
    })
  })

  describe('where the value cannot be stored', () => {
    it('should make it at each read of a frozen object, and refuse an assignment', () => {
      let count = 0
      const obj: { x?: number } = defineLazyProperty({}, 'x', () => {
        return ++count
      })
      Object.freeze(obj)
      expect([obj.x, obj.x]).toEqual([1, 2])
      expect(() => {
        obj.x = 5
      }).toThrow(TypeError)
    })

    it('should make it at each read of a property that is not configurable, and refuse an assignment', () => {
      let count = 0
      const make = () => {
        return ++count
      }
      const obj: { x?: number } = defineLazyProperty({}, 'x', make, { configurable: false })
      expect([obj.x, obj.x]).toEqual([1, 2])
      expect(() => {
        obj.x = 5
      }).toThrow(TypeError)
    })
  })

  describe('on a prototype', () => {
    class Item {
      declare label: string
      constructor(readonly id: number) {}
    }
    defineLazyProperty(Item.prototype, 'label', function () {
      return `item ${this.id}`
    })

    it('should give each instance its own value', () => {
      const [a, b] = [new Item(1), new Item(2)]
      expect([a.label, b.label]).toEqual(['item 1', 'item 2'])
      expect(Object.hasOwn(a, 'label')).toBe(true)
    })

    it('should keep what is assigned to one instance from the others', () => {
      const [a, b] = [new Item(1), new Item(2)]
      a.label = 'secret of a'
      expect([a.label, b.label]).toEqual(['secret of a', 'item 2'])
    })
  })

  describe('type', () => {
    it('should type `this` as the object, and return it as it is typed', () => {
      const result = defineLazyProperty({ n: 2 }, 'double', function () {
        expectTypeOf(this).toEqualTypeOf<{ n: number }>()
        return this.n * 2
      })
      expectTypeOf(result).toEqualTypeOf<{ n: number }>()
      expect(Reflect.get(result, 'double')).toBe(4)
    })
  })
})
