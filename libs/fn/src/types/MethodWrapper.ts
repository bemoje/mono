import type { AnyFunction } from 'type-fest'

/**
 * Returns the replacement of a method of the target, or undefined to leave it as it is.
 */
export type MethodWrapper<T extends object = object> = (
  target: T,
  key: string | symbol,
  method: AnyFunction
) => AnyFunction | undefined
