import type { Constructor } from 'type-fest'
import { findClass } from './internal/findClass'
import { getPrototypeChain } from './getPrototypeChain'
import { isClassPrototype } from './internal/isClassPrototype'

/**
 * The superclasses of a class, or of the class of a prototype or an instance, the nearest first. They end in the
 * `Object` of the target's realm. The class itself is left out, so the chain of `Object` and of a plain object is
 * empty, as is that of an object that has no class. With `includeSelf`, the class comes before its superclasses.
 *
 * A class stands for itself here, where `className` and `constructorOf` take it as a `Function`.
 */
export function getClassChain(target: object, options?: { includeSelf?: boolean }): Constructor<object>[] {
  const ownClass = isClass(target) ? target : findClass(target)
  if (!ownClass) {
    return []
  }
  const superClasses = getPrototypeChain(ownClass.prototype)
    .filter(isClassPrototype)
    .map((prototype) => {
      return prototype.constructor
    })
  return options?.includeSelf ? [ownClass, ...superClasses] : superClasses
}

/** An arrow function, a method, an async function and `Function.prototype` have no `prototype`: they are instances. */
function isClass(value: object): value is Constructor<object> {
  return typeof value === 'function' && Object.hasOwn(value, 'prototype') && isConstructor(value)
}

/** A generator function has a `prototype` too, but `new` refuses it. */
function isConstructor(value: object): boolean {
  try {
    // makes a plain object, and does not call the function
    Reflect.construct(Object, [], value as Constructor<object>)
    return true
  } catch {
    return false
  }
}
