import { findClass } from './internal/findClass'

/**
 * Returns the class of the given object, taken from its prototype chain.
 * Throws a TypeError for an object that has no class, such as one without a prototype.
 */
export function constructorOf<T = object>(o: T) {
  const ctor = findClass(o)
  if (!ctor) {
    throw new TypeError('The object has no class')
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the caller says what class it expects
  return ctor as any
}
