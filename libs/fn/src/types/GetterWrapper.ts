import type { AnyGetter } from '@bemoje/types/AnyGetter'

/**
 * Returns the function that replaces a getter in wrapMethods, or undefined to leave it as it is.
 */
export type GetterWrapper<T extends object = object> = (
  target: T,
  key: string | symbol,
  getter: AnyGetter
) => AnyGetter | undefined
