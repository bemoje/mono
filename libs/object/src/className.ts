import { constructorOf } from './constructorOf'

/**
 * The name of the class of an object, taken from its prototype chain. A class is a `'Function'`.
 * Throws a TypeError for an object that has no class, such as one without a prototype.
 */
export function className(target: object): string {
  return constructorOf(target).name
}
