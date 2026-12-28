import type { PropertyAttributes } from './types/PropertyAttributes'

/**
 * Defines a method as a class does: writable and configurable, not enumerable.
 */
export function defineMethod<T extends object>(
  object: T,
  key: PropertyKey,
  method: (this: T, ...args: any[]) => unknown,
  attributes?: PropertyAttributes
): T {
  return Object.defineProperty(object, key, {
    configurable: true,
    enumerable: false,
    writable: true,
    ...attributes,
    value: method,
  })
}
