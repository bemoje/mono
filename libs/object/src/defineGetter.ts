import type { PropertyAttributes } from './types/PropertyAttributes'

/**
 * Defines a getter as a class does: configurable, not enumerable. A setter that is there stays.
 */
export function defineGetter<T extends object, V>(
  object: T,
  key: PropertyKey,
  get: (this: T) => V,
  attributes?: Omit<PropertyAttributes, 'writable'>
): T {
  return Object.defineProperty(object, key, { configurable: true, enumerable: false, ...attributes, get })
}
