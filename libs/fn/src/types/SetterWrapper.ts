import type { AnySetter } from '@bemoje/types/AnySetter'

/**
 * Returns the function that replaces a setter in wrapMethods, or undefined to leave it as it is.
 */
export type SetterWrapper<T extends object = object> = (
  target: T,
  key: string | symbol,
  setter: AnySetter
) => AnySetter | undefined
