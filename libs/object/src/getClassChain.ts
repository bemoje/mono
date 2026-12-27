import type { AnyConstructor } from '@bemoje/types/AnyConstructor'
import { findClass } from './internal/findClass'
import { getPrototypeChain } from './getPrototypeChain'

/**
 * Get the class constructor chain for any target (constructor, prototype, or instance).
 * Always returns constructors/classes, never prototype objects.
 * By default excludes the target's own constructor (returns superclasses only).
 * Ends in the `Object` of the target's realm.
 * Empty for an object that has no class, such as one without a prototype.
 */
export function getClassChain(
  target: object | AnyConstructor,
  options?: { includeSelf?: boolean }
): AnyConstructor[] {
  // as a target, a class stands for itself, not for its class `Function`
  const ctor = typeof target === 'function' ? (target as AnyConstructor) : findClass(target)
  if (!ctor) {
    return []
  }

  const superClasses = listSuperClasses(ctor)

  // `Object` ends its own chain: not listed twice
  return options?.includeSelf && ctor !== superClasses.at(-1) ? [ctor, ...superClasses] : superClasses
}

function listSuperClasses(ctor: AnyConstructor): AnyConstructor[] {
  const result: AnyConstructor[] = []
  let parent: object | null = Reflect.getPrototypeOf(ctor)
  while (parent && isClass(parent)) {
    result.push(parent)
    parent = Reflect.getPrototypeOf(parent)
  }

  // the classes end at `Function.prototype`, and its chain at the `Object.prototype` of the same realm
  const root = parent && findClass(getPrototypeChain(parent, { includeSelf: true }).at(-1))
  return root ? [...result, root] : result
}

/** `Function.prototype`, of any realm, is a function but has no `prototype`. */
function isClass(value: object): value is AnyConstructor {
  return typeof value === 'function' && Object.hasOwn(value, 'prototype')
}
