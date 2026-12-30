import type { AbstractConstructor } from 'type-fest'

/**
 * Copies the members of the prototype of one class to that of another, but `'constructor'`, the given keys and what the
 * target has. Only what the source itself declares is copied, not what it inherits. A copied method that reads a
 * `#` private member of the source throws a TypeError on an instance of the target.
 */
export function inheritPrototypeMembers<T extends AbstractConstructor<object>>(
  target: T,
  source: AbstractConstructor<object>,
  ignoreKeys: readonly PropertyKey[] = []
): T {
  const ignore: Set<PropertyKey> = new Set([...ignoreKeys, 'constructor'])
  for (const key of Reflect.ownKeys(source.prototype)) {
    if (!ignore.has(key) && !Object.hasOwn(target.prototype, key)) {
      const des = Object.getOwnPropertyDescriptor(source.prototype, key)
      if (des) {
        Object.defineProperty(target.prototype, key, des)
      }
    }
  }
  return target
}
