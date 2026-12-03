import type { AnyFunction } from '@bemoje/types/AnyFunction'

/**
 * Returns the function that replaces a method in wrapMethods, or undefined to leave it as it is.
 */
export type MethodWrapper<T extends object = object> = (
  target: T,
  key: string | symbol,
  method: AnyFunction
) => AnyFunction | undefined
