import { constructorOf } from './constructorOf'

/**
 * Get the class name of an object, taken from its prototype chain.
 * Throws a TypeError for an object that has no class, such as one without a prototype.
 */
export function className(target: object): string {
  return constructorOf(target).name
}
