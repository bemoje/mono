/**
 * The value of an own property, or `undefined` where the object has no such property of its own: `'constructor'` and
 * `'toString'` are not found on every object.
 */
export function getOwnProperty<T extends object, K extends keyof T>(object: T, key: K): T[K] | undefined
export function getOwnProperty<T extends object>(
  object: T,
  key: PropertyKey
): [keyof T] extends [never] ? unknown : T[keyof T] | undefined
export function getOwnProperty(object: object, key: PropertyKey): unknown {
  return Object.hasOwn(object, key) ? Reflect.get(object, key) : undefined
}
