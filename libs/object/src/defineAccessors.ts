import type { AccessorDescriptor } from './types/AccessorDescriptor'

/**
 * Defines a getter, a setter or both as a class does: configurable, not enumerable.
 */
export function defineAccessors<T extends object, V>(
  object: T,
  key: PropertyKey,
  descriptor: AccessorDescriptor<V> & ThisType<T>
): T {
  return Object.defineProperty(object, key, { configurable: true, enumerable: false, ...descriptor })
}
