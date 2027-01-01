import type { PropertyAttributes } from './types/PropertyAttributes'

/**
 * Defines a property whose value is made when it is first read, and is then a plain, writable value with the same
 * attributes: configurable and not enumerable by default. Assigned before, it is never made.
 *
 * Defined on a prototype, each instance gets its own value, but a read on the prototype itself makes one for all.
 * Where the value cannot be stored, as on a frozen object or a property that is not configurable, each read makes it
 * and an assignment throws.
 */
export function defineLazyProperty<T extends object, V>(
  object: T,
  key: PropertyKey,
  get: (this: T) => V,
  attributes?: Omit<PropertyAttributes, 'writable'>
): T {
  // eslint-disable-next-line bemoje/boolean-option-off-by-default -- JavaScript's own word for the attribute
  const { configurable = true, enumerable = false } = attributes ?? {}

  function valueDescriptor(value: V): PropertyDescriptor {
    return { configurable, enumerable, writable: true, value }
  }

  return Object.defineProperty(object, key, {
    configurable,
    enumerable,
    get(this: T) {
      const value = get.call(this)
      // false, not a throw, where the property cannot be redefined
      Reflect.defineProperty(this, key, valueDescriptor(value))
      return value
    },
    set(this: T, value: V) {
      Object.defineProperty(this, key, valueDescriptor(value))
    },
  })
}
