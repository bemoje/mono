import type { Constructor } from 'type-fest'
import { getClassChain } from './getClassChain'

/**
 * The superclass of a class, or of the class of a prototype or an instance. `undefined` where there is none: for
 * `Object`, a plain object, a class that extends `null` and an object that has no class.
 */
export function getSuperClass(target: object): Constructor<object> | undefined {
  return getClassChain(target)[0]
}
