import { defineGetter } from './defineGetter'
import { defineValue } from './defineValue'
import type { AccessorsDescriptorAttributes } from './types/AccessorsDescriptorAttributes'

/**
 * Define a lazy property that evaluates its getter on first access and then caches the value.
 */
export function defineLazyProperty<T extends object, V>(
  obj: T,
  key: PropertyKey,
  get: (this: T) => V,
  des?: AccessorsDescriptorAttributes
) {
  function getter(this: T) {
    const value = get.call(this)
    defineValue(this, key, value)
    return value
  }
  return defineGetter(obj, key, getter, des)
}
