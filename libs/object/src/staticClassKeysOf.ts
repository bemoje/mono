import type { IgnoreKey } from './internal/ignoreKeys'
import type { StaticClassKeyof } from './types/StaticClassKeyof'
import { ignoreKeys } from './internal/ignoreKeys'

/**
 * Returns the static string-property keys of a class but without the natively built-in keys 'length', 'name', and 'prototype'.
 */
export function staticClassKeysOf<T extends new (...args: any[]) => unknown>(cls: T): StaticClassKeyof<T>[] {
  const keys = Object.getOwnPropertyNames(cls)
  return keys.filter((key) => {
    return !ignoreKeys.includes(key as IgnoreKey)
  }) as StaticClassKeyof<T>[]
}
