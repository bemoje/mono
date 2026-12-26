import { getPrototypeChain } from './getPrototypeChain'
import { hasOwnProperty } from './hasOwnProperty'

/**
 * Determines if a property is defined on an object's prototype chain, not including the object itself.
 */
export function hasPrototypeChainProperty<T extends object>(object: T, key: PropertyKey): boolean {
  return getPrototypeChain(object).some((prototype) => {
    return hasOwnProperty(prototype, key)
  })
}
