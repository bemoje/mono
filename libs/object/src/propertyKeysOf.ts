import type { PropertyKeysOptions } from './types/PropertyKeysOptions'
import { getPrototypeChain } from './getPrototypeChain'
import { isEnumerable } from './isEnumerable'

/**
 * The own property keys of an object, in the order of `Reflect.ownKeys`: all, or those that the options keep. With
 * `chain`, those of its prototypes follow, `Object.prototype` included. A key that several of them have is that of the
 * nearest, which says whether it is enumerable. A number key is a string, also in `ignore`.
 * @example
 * propertyKeysOf(new Dog(), { type: 'string', chain: true, ignore: propertyKeysOf(Object.prototype) })
 */
export function propertyKeysOf(object: object, options: PropertyKeysOptions & { type: 'string' }): string[]
export function propertyKeysOf(object: object, options: PropertyKeysOptions & { type: 'symbol' }): symbol[]
export function propertyKeysOf(object: object, options?: PropertyKeysOptions): (string | symbol)[]
export function propertyKeysOf(object: object, options: PropertyKeysOptions = {}): (string | symbol)[] {
  const { type, enumerable } = options
  const ignored = new Set(Array.from(options.ignore ?? [], keyOfProperty))
  const holders = options.chain ? getPrototypeChain(object, { includeSelf: true }) : [object]
  return Array.from(holdersByKey(holders))
    .filter(([key, holder]) => {
      const isOfType = type === undefined || typeof key === type
      const isAsVisible = enumerable === undefined || isEnumerable(holder, key) === enumerable
      return isOfType && isAsVisible && !ignored.has(key)
    })
    .map(([key]) => {
      return key
    })
}

/** Each key with the first object that has it. */
function holdersByKey(objects: readonly object[]): Map<string | symbol, object> {
  const holders = new Map<string | symbol, object>()
  for (const object of objects) {
    for (const key of Reflect.ownKeys(object)) {
      if (!holders.has(key)) {
        holders.set(key, object)
      }
    }
  }
  return holders
}

function keyOfProperty(key: PropertyKey): string | symbol {
  return typeof key === 'number' ? String(key) : key
}
