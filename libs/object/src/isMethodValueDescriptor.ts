import type { TypedValuePropertyDescriptor } from './types/TypedValuePropertyDescriptor'

/**
 * Checks if a property descriptor represents a method (function value descriptor).
 */
export function isMethodValueDescriptor(
  descriptor: PropertyDescriptor
): descriptor is TypedValuePropertyDescriptor<typeof Function.prototype> {
  return typeof descriptor.value === 'function' && descriptor.value !== Function.prototype
}
