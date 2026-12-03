import type { IgnoreKey } from '../internal/ignoreKeys'

/**
 * Returns the static string-property keys of a class but without the natively built-in keys 'length', 'name', and 'prototype'.
 */
export type StaticClassKeyof<T extends new (...args: any[]) => unknown> = Exclude<keyof T, IgnoreKey>
