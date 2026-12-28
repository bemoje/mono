import type { Constructor } from 'type-fest'
import { getPrototypeChain } from '../getPrototypeChain'
import { isClassPrototype } from './isClassPrototype'

/** The class of a value: that of the nearest class prototype, itself or one it inherits from. */
export function findClass(value: unknown): Constructor<object> | undefined {
  const hasNoClass = value === null || value === undefined
  // boxed, as `''`, `0` and `false` have a class too
  const chain = hasNoClass ? [] : getPrototypeChain(new Object(value), { includeSelf: true })
  return chain.find(isClassPrototype)?.constructor
}
