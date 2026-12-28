import type { ValueDescriptorAttributes } from './types/ValueDescriptorAttributes'

/**
 * Define a value property on an object with enhanced descriptor handling.
 */
export function defineValue<T extends object, V>(
  obj: T,
  key: PropertyKey,
  value: V,
  des?: ValueDescriptorAttributes
) {
  return Object.defineProperty<T>(obj, key, { configurable: true, enumerable: true, ...des, value })
}
