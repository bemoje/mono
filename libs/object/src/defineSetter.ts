import type { PropertyAttributes } from './types/PropertyAttributes'

/**
 * Defines a setter as a class does: configurable, not enumerable. A getter that is there stays, a value is lost.
 */
export function defineSetter<T extends object, V>(
  object: T,
  key: PropertyKey,
  set: (this: T, value: V) => void,
  attributes?: Omit<PropertyAttributes, 'writable'>
): T {
  return Object.defineProperty(object, key, { configurable: true, enumerable: false, ...attributes, set })
}
