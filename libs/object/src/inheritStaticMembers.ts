import type { AbstractConstructor } from 'type-fest'

/**
 * Copies the static members of one class to another, but `'prototype'`, `'name'`, the given keys and what the target has.
 * Only what the source itself declares is copied, not what it inherits. A copied method that reads a static `#` private
 * member of the source through `this` throws a TypeError on the target.
 */
export function inheritStaticMembers<T extends AbstractConstructor<object>>(
  target: T,
  source: AbstractConstructor<object>,
  ignoreKeys: readonly PropertyKey[] = []
): T {
  const ignore: Set<PropertyKey> = new Set([...ignoreKeys, 'prototype', 'name'])
  for (const key of Reflect.ownKeys(source)) {
    if (!ignore.has(key) && !Object.hasOwn(target, key)) {
      const des = Object.getOwnPropertyDescriptor(source, key)
      if (des) {
        Object.defineProperty(target, key, des)
      }
    }
  }
  return target
}
