import type { AnyFunction } from 'type-fest'
import type { AbstractConstructor } from 'type-fest'
import type { Constructor } from 'type-fest'
import { findClass } from './internal/findClass'

/**
 * The class of a value, taken from its prototype chain: of a class that is `Function`. It is typed to make what the
 * value is typed as, so an object literal, whose class is `Object`, says more than it makes.
 * Throws a TypeError for a value that has no class, such as an object without a prototype.
 */
export function constructorOf<T>(value: T): Constructor<Instance<T>> {
  const ctor = findClass(value)
  if (!ctor) {
    throw new TypeError('The object has no class.')
  }
  return ctor as Constructor<Instance<T>>
}

/** A primitive is boxed: `new String()` is an object. */
type Instance<T> = T extends AnyFunction | AbstractConstructor<unknown>
  ? AnyFunction
  : T extends object
    ? T
    : object
