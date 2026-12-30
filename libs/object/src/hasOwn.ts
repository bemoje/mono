import type * as example from '../examples/hasOwn.example'

/**
 * `Object.hasOwn`, as a guard of the key. For an array and a record of any string, number or symbol key it is
 * a plain boolean: there, a key that is missing now is still a key.
 *
 * @see {@link example}
 */
export function hasOwn<T extends object>(
  object: [Extract<PropertyKey, keyof T>] extends [never] ? never : T,
  key: PropertyKey
): boolean
export function hasOwn<T extends object>(object: T, key: PropertyKey): key is keyof T
export function hasOwn(object: object, key: PropertyKey): boolean {
  return Object.hasOwn(object, key)
}
