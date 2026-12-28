import type { ValueDescriptorAttributes } from './types/ValueDescriptorAttributes'

/**
 * Define a method property on an object with enhanced descriptor handling.
 */
export function defineMethod<T extends object, V>(
  obj: T,
  key: PropertyKey,
  value: V,
  des?: ValueDescriptorAttributes
) {
  return Object.defineProperty<T>(obj, key, {
    configurable: true,
    writable: true,
    enumerable: false,
    ...des,
    value,
  })
}
