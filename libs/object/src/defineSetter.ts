import type { AccessorsDescriptorAttributes } from './types/AccessorsDescriptorAttributes'

/**
 * Define a setter property on an object with enhanced descriptor handling.
 */
export function defineSetter<T extends object, V>(
  obj: T,
  key: PropertyKey,
  set: (value: V) => void,
  des?: AccessorsDescriptorAttributes
) {
  return Object.defineProperty<T>(obj, key, { configurable: true, enumerable: false, ...des, set })
}
