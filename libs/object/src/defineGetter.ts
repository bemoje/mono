import type { AccessorsDescriptorAttributes } from './types/AccessorsDescriptorAttributes'

/**
 * Define a getter property on an object with enhanced descriptor handling.
 */
export function defineGetter<T extends object, V>(
  obj: T,
  key: PropertyKey,
  get: () => V,
  des?: AccessorsDescriptorAttributes
) {
  return Object.defineProperty<T>(obj, key, { configurable: true, enumerable: false, ...des, get })
}
