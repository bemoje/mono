import type { AccessorDescriptor } from './types/AccessorDescriptor'
import type { ValueDescriptor } from './types/ValueDescriptor'

/**
 * Utility function for defining properties on objects with enhanced descriptor handling.
 */
export function defineProperty<T extends object>(
  obj: T, //
  key: PropertyKey,
  des: ValueDescriptor<T> | AccessorDescriptor<T>
) {
  return Object.defineProperty<T>(obj, key, { configurable: true, ...des })
}
